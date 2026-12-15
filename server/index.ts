import { execFile } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { homedir } from "node:os";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";
import type {
	MovePlan,
	MoveReceipt,
	RevealTarget,
	ScanTicket,
	SourceInfo,
} from "../src/lib/types.ts";
import { revealInvocation, resolveReveal } from "../src/lib/reveal.ts";
import { readWorkspace, writeWorkspace } from "./workspace.ts";
import { cancelAllScans } from "./scans.ts";
import {
	API_HOST,
	API_PORT,
	BIN_MARKER,
	BIN_NAME,
	DEMO_ROOT,
	MAX_BODY_BYTES,
	MAX_DECODE_BYTES,
	VOLUMES_DIR,
} from "./config.ts";
import { readFolderInfo } from "./folder-info.ts";
import { tryTrashFiles } from "./trash.ts";
import { forgetMove, lookupOrigin } from "./move-log.ts";
import { applyMove, createFolder, undoMoves, type MoveContext } from "./move.ts";
import { browseFolders, listSources, resolveSource } from "./mounts.ts";
import { type ScanEvent, startScan, subscribe } from "./scans.ts";
import { insideRoot, snapshotFrom, walkLibrary, type WalkResult } from "./walk.ts";

const MEDIA_ROOTS = [VOLUMES_DIR, homedir(), DEMO_ROOT];

const MIME: Record<string, string> = {
	".mp3": "audio/mpeg",
	".wav": "audio/wav",
	".aiff": "audio/aiff",
	".aif": "audio/aiff",
	".flac": "audio/flac",
	".m4a": "audio/mp4",
	".aac": "audio/aac",
	".ogg": "audio/ogg",
	".oga": "audio/ogg",
	".opus": "audio/ogg",
	".wma": "audio/x-ms-wma",
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".svg": "image/svg+xml",
	".json": "application/json; charset=utf-8",
};

let activeSource: SourceInfo | null = null;
let activeWalk: WalkResult | null = null;
const run = promisify(execFile);
/** Accumulated across scans: another client must not invalidate already-loaded media ids. */
const trackIndex = new Map<string, string>();
const durationCache = new Map<string, number | null>();

function sendJson(res: ServerResponse, status: number, body: unknown): void {
	res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
	res.end(JSON.stringify(body));
}

function sendError(res: ServerResponse, status: number, message: string): void {
	sendJson(res, status, { error: message });
}

async function readJson<T>(req: IncomingMessage): Promise<T> {
	const chunks: Buffer[] = [];
	let size = 0;
	for await (const chunk of req) {
		const buffer = chunk as Buffer;
		size += buffer.length;
		if (size > MAX_BODY_BYTES) throw new Error("Request Body zu gross");
		chunks.push(buffer);
	}
	return JSON.parse(Buffer.concat(chunks).toString("utf8")) as T;
}

function context(): MoveContext {
	if (!activeSource || !activeWalk) throw new Error("Keine Quelle ausgewählt");
	return { root: activeSource.path, source: activeSource, walk: activeWalk };
}

async function serveStatic(res: ServerResponse, pathname: string): Promise<void> {
	const distRoot = path.join(process.cwd(), "dist");
	const relative = pathname === "/" ? "index.html" : pathname.slice(1);
	const target = path.resolve(distRoot, relative);
	if (!insideRoot(distRoot, target)) {
		sendError(res, 403, "Pfad ausserhalb von dist");
		return;
	}
	try {
		const stat = await fs.stat(target);
		if (!stat.isFile()) throw new Error("not a file");
		res.writeHead(200, {
			"Content-Type": MIME[path.extname(target).toLowerCase()] ?? "application/octet-stream",
			"Content-Length": stat.size,
			"Cache-Control": "no-store",
		});
		createReadStream(target).pipe(res);
	} catch {
		res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
		res.end(
			"<h1>Traxer</h1><p>Für den Entwicklungsbetrieb <code>npm run dev</code> + <code>npm run dev:api</code> starten. Für den Produktivbetrieb erst <code>npm run build</code>, dann <code>npm start</code>.</p>",
		);
	}
}

async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
	const url = new URL(req.url ?? "/", "http://localhost");
	const pathname = url.pathname;
	try {
		if (pathname === "/api/health") {
			sendJson(res, 200, {
				ok: true,
				source: activeSource?.name ?? null,
				maxDecodeBytes: MAX_DECODE_BYTES,
			});
			return;
		}
		if (pathname === "/api/sources") {
			sendJson(res, 200, await listSources());
			return;
		}
		if (pathname === "/api/browse") {
			const requested = url.searchParams.get("path") ?? "";
			if (!requested) {
				sendError(res, 400, "path fehlt");
				return;
			}
			sendJson(
				res,
				200,
				await browseFolders(
					requested,
					url.searchParams.get("q") ?? "",
					url.searchParams.get("parentId") ?? "",
				),
			);
			return;
		}
		if (pathname === "/api/workspace" && req.method === "GET") {
			sendJson(res, 200, { state: await readWorkspace() });
			return;
		}
		if (pathname === "/api/workspace" && req.method === "POST") {
			const state = await writeWorkspace(await readJson<unknown>(req));
			sendJson(res, 200, { state });
			return;
		}
		if (pathname === "/api/library") {
			if (!activeSource || !activeWalk) {
				sendJson(res, 200, { source: null, folders: [], tracks: [] });
				return;
			}
			sendJson(res, 200, snapshotFrom(activeWalk, activeSource));
			return;
		}
		if (pathname === "/api/sources/select" && req.method === "POST") {
			const selection = await readJson<{ id: string } | { path: string }>(req);
			const resolved = await resolveSource(selection);
			activeSource = resolved;
			activeWalk = null;
			const scanId = startScan(resolved.path, resolved, (snapshot, index) => {
				for (const [id, absolute] of index) trackIndex.set(id, absolute);
				activeWalk = {
					folders: snapshot.folders,
					tracks: snapshot.tracks,
					index,
					truncated: snapshot.truncated ?? false,
				};
			});
			const ticket: ScanTicket = { scanId, status: "scanning" };
			sendJson(res, 200, ticket);
			return;
		}
		if (pathname === "/api/scan") {
			const id = url.searchParams.get("id") ?? "";
			res.writeHead(200, {
				"Content-Type": "text/event-stream; charset=utf-8",
				"Cache-Control": "no-cache, no-transform",
				Connection: "keep-alive",
				"X-Accel-Buffering": "no",
			});
			res.flushHeaders();
			res.write(": connected\n\n");
			let unsubscribe: () => void = () => undefined;
			const send = (event: ScanEvent): void => {
				res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
				if (event.type !== "progress") {
					unsubscribe();
					res.end();
				}
			};
			unsubscribe = subscribe(id, send);
			req.on("close", unsubscribe);
			return;
		}
		if (pathname === "/api/folder-info") {
			const requested = url.searchParams.get("path") ?? "";
			const sources = await listSources();
			const roots = sources
				.filter((node) => node.selectable && node.path.startsWith("/"))
				.map((node) => node.path);
			try {
				const { absolute } = resolveReveal({ kind: "folder", path: requested }, roots, new Map());
				sendJson(res, 200, await readFolderInfo(absolute, lookupOrigin));
			} catch (error) {
				sendError(res, 400, error instanceof Error ? error.message : String(error));
			}
			return;
		}
		if (pathname === "/api/discard-file" && req.method === "POST") {
			const body = await readJson<{ folderPath: string; name: string }>(req);
			const sources = await listSources();
			const roots = sources
				.filter((node) => node.selectable && node.path.startsWith("/"))
				.map((node) => node.path);
			const filePath = resolveReveal(
				{ kind: "folder", path: `${body.folderPath}/${body.name}` },
				roots,
				new Map(),
			).absolute;
			if (!(await fs.stat(filePath)).isFile()) throw new Error("Keine Audiodatei am Pfad");
			const ctx = context();
			const root = await fs.realpath(path.resolve(ctx.root));
			const trashed = await tryTrashFiles([filePath]);
			if (!trashed) {
				const bin = path.join(root, BIN_NAME);
				await fs.mkdir(bin, { recursive: true });
				await fs.writeFile(path.join(bin, BIN_MARKER), "Traxer BIN folder\n").catch(() => {});
				const extension = path.extname(body.name);
				const stem = path.basename(body.name, extension);
				let candidate = path.join(bin, body.name);
				let suffix = 1;
				while (existsSync(candidate)) {
					candidate = path.join(bin, `${stem}-${suffix}${extension}`);
					suffix += 1;
				}
				await fs.rename(filePath, candidate);
			}
			forgetMove(filePath);
			ctx.walk = await walkLibrary(root, ctx.source);
			activeWalk = ctx.walk;
			sendJson(res, 200, {
				snapshot: snapshotFrom(ctx.walk, ctx.source),
				removedPath: filePath,
			});
			return;
		}
		if (pathname === "/api/restore-file" && req.method === "POST") {
			const body = await readJson<{
				toAbsolute: string;
				fromAbsolute: string;
				trackId: string;
			}>(req);
			const sources = await listSources();
			const roots = sources
				.filter((node) => node.selectable && node.path.startsWith("/"))
				.map((node) => node.path);
			try {
				const current = resolveReveal(
					{ kind: "folder", path: body.toAbsolute },
					roots,
					new Map(),
				).absolute;
				const original = resolveReveal(
					{ kind: "folder", path: body.fromAbsolute },
					roots,
					new Map(),
				).absolute;
				if (!(await fs.stat(current)).isFile()) throw new Error("Keine Datei am Zielort");
				if (existsSync(original)) throw new Error("Ursprungspfad ist bereits belegt");
				await fs.mkdir(path.dirname(original), { recursive: true });
				await fs.rename(current, original);
				forgetMove(current);
				const ctx = context();
				ctx.walk = await walkLibrary(ctx.root, ctx.source);
				activeWalk = ctx.walk;
				sendJson(res, 200, {
					snapshot: snapshotFrom(ctx.walk, ctx.source),
					trackId: body.trackId,
				});
			} catch (error) {
				sendError(res, 409, error instanceof Error ? error.message : String(error));
			}
			return;
		}
		if (pathname === "/api/favorite-status" && req.method === "POST") {
			const body = await readJson<{ paths: readonly string[] }>(req);
			const sources = await listSources();
			const roots = [
				...MEDIA_ROOTS,
				...sources
					.filter((node) => node.selectable && node.path.startsWith("/"))
					.map((node) => node.path),
			];
			const statuses: Record<string, boolean> = {};
			for (const folderPath of (body.paths ?? []).slice(0, 100)) {
				let available = false;
				try {
					if (roots.some((root) => insideRoot(root, folderPath))) {
						available = (await fs.stat(folderPath)).isDirectory();
					}
				} catch {
					available = false; // e.g. the USB volume was unplugged
				}
				statuses[folderPath] = available;
			}
			sendJson(res, 200, { statuses });
			return;
		}
		if (pathname === "/api/duration") {
			const id = url.searchParams.get("id") ?? "";
			const absolute = trackIndex.get(id);
			if (!absolute) {
				sendError(res, 404, "Track nicht gefunden");
				return;
			}
			if (durationCache.has(id)) {
				sendJson(res, 200, { durationSec: durationCache.get(id) ?? null });
				return;
			}
			let durationSec: number | null = null;
			try {
				const { stdout } = await run("ffprobe", [
					"-v",
					"error",
					"-show_entries",
					"format=duration",
					"-of",
					"default=noprint_wrappers=1:nokey=1",
					absolute,
				]);
				const parsed = Number.parseFloat(stdout.trim());
				if (Number.isFinite(parsed) && parsed > 0) durationSec = parsed;
			} catch {
				durationSec = null;
			}
			durationCache.set(id, durationSec);
			sendJson(res, 200, { durationSec });
			return;
		}
		if (pathname === "/api/folder" && req.method === "POST") {
			const body = await readJson<{
				parentFolderId?: string;
				name: string;
				parentPath?: string;
			}>(req);
			const ctx = context();
			const result = await createFolder(
				ctx,
				body.parentFolderId ?? ".",
				body.name,
				body.parentPath,
			);
			activeWalk = ctx.walk;
			sendJson(res, 200, result);
			return;
		}
		if (pathname === "/api/reveal" && req.method === "POST") {
			const target = await readJson<RevealTarget>(req);
			const sources = await listSources();
			const roots = sources
				.filter((node) => node.selectable && node.path.startsWith("/"))
				.map((node) => node.path);
			const resolution = resolveReveal(target, roots, trackIndex);
			await fs.stat(resolution.absolute);
			await run(
				...(() => {
					const invocation = revealInvocation(resolution, process.platform);
					return [invocation.command, [...invocation.args]] as const;
				})(),
			);
			sendJson(res, 200, { path: resolution.absolute, kind: resolution.kind });
			return;
		}
		if (pathname === "/api/move" && req.method === "POST") {
			const plan = await readJson<MovePlan>(req);
			const ctx = context();
			const result = await applyMove(ctx, plan);
			activeWalk = ctx.walk;
			sendJson(res, 200, result);
			return;
		}
		if (pathname === "/api/undo" && req.method === "POST") {
			const body = await readJson<{ receipts: readonly MoveReceipt[] }>(req);
			const ctx = context();
			const result = await undoMoves(ctx, body.receipts);
			activeWalk = ctx.walk;
			sendJson(res, 200, result);
			return;
		}
		if (pathname === "/api/media") {
			const id = url.searchParams.get("id") ?? "";
			let absolute = trackIndex.get(id) ?? null;
			if (!absolute && url.searchParams.get("path")) {
				absolute = resolveReveal(
					{ kind: "folder", path: url.searchParams.get("path") ?? "" },
					MEDIA_ROOTS,
					new Map(),
				).absolute;
			}
			if (!absolute) {
				sendError(res, 404, "Track nicht gefunden");
				return;
			}
			const stat = await fs.stat(absolute);
			if (!stat.isFile()) throw new Error("Keine Audiodatei am Pfad");
			res.writeHead(200, {
				"Content-Type": MIME[path.extname(absolute).toLowerCase()] ?? "application/octet-stream",
				"Content-Length": stat.size,
				"Accept-Ranges": "none",
				"Cache-Control": "no-store",
			});
			createReadStream(absolute).pipe(res);
			return;
		}
		if (pathname.startsWith("/api/")) {
			sendError(res, 404, `Unbekannter Endpunkt: ${pathname}`);
			return;
		}
		await serveStatic(res, pathname);
	} catch (error) {
		if (res.headersSent) {
			res.destroy();
			return;
		}
		sendError(res, 400, error instanceof Error ? error.message : String(error));
	}
}

process.on("unhandledRejection", (reason) => console.error("unhandled rejection", reason));
process.on("uncaughtException", (error) => console.error("uncaught exception", error));

const server = createServer((req, res) => {
	void handle(req, res).catch((error) => console.error("request failed", error));
});
server.listen(API_PORT, API_HOST, () => {
	console.log(`traxer api ready on http://${API_HOST}:${API_PORT}`);
});

function shutdown(signal: string): void {
	console.log(`traxer api shutting down (${signal})`);
	const cancelled = cancelAllScans();
	if (cancelled > 0) console.log(`cancelled ${cancelled} scan worker(s)`);
	server.close(() => {
		console.log("traxer api stopped");
		process.exit(0);
	});
	// SSE clients hold connections open; close them so shutdown never hangs.
	if (typeof server.closeAllConnections === "function") server.closeAllConnections();
	setTimeout(() => process.exit(0), 3_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGHUP", () => shutdown("SIGHUP"));
