import { constants as fsConstants } from "node:fs";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { homedir } from "node:os";
import { MoveTargetKind, ProviderId } from "../src/lib/enums.ts";
import { isInOsTrash } from "../src/lib/trash.ts";
import type {
	FolderNode,
	MovePlan,
	MoveReceipt,
	MutationResult,
	SourceInfo,
} from "../src/lib/types.ts";
import { resolveReveal } from "../src/lib/reveal.ts";
import { forgetMoveReceipts, recordMove } from "./move-log.ts";
import { BIN_MARKER, BIN_NAME, VOLUMES_DIR } from "./config.ts";
import { tryTrashFiles } from "./trash.ts";
import { listSources } from "./mounts.ts";
import { insideRoot, snapshotFrom, walkLibrary, type WalkResult } from "./walk.ts";

export interface MoveContext {
	readonly root: string;
	readonly source: SourceInfo;
	walk: WalkResult;
}

function hasControlChars(value: string): boolean {
	for (const character of value) {
		const code = character.codePointAt(0) ?? 0;
		if (code < 32 || code === 127) return true;
	}
	return false;
}

function sanitizeFolderName(name: string): string {
	const trimmed = name.trim();
	if (!trimmed || trimmed === "." || trimmed === ".." || trimmed.length > 120) {
		throw new Error("Ungültiger Ordnername");
	}
	if (trimmed.includes("/") || trimmed.includes("\\") || hasControlChars(trimmed)) {
		throw new Error("Ordnername enthält unerlaubte Zeichen");
	}
	return trimmed;
}

async function assertWritable(directory: string): Promise<void> {
	try {
		await fs.access(directory, fsConstants.W_OK);
	} catch {
		throw new Error(`Keine Schreibrechte: ${directory}`);
	}
}

async function uniqueDestination(directory: string, filename: string): Promise<string> {
	const parsed = path.parse(filename);
	let candidate = path.join(directory, filename);
	let suffix = 1;
	while (true) {
		try {
			await fs.access(candidate);
			candidate = path.join(directory, `${parsed.name}-${suffix}${parsed.ext}`);
			suffix += 1;
		} catch {
			return candidate;
		}
	}
}

async function resolveTarget(
	ctx: MoveContext,
	target: MovePlan["target"],
): Promise<{ directory: string; folder: FolderNode | null }> {
	const root = await fs.realpath(path.resolve(ctx.root));
	if (target.kind === MoveTargetKind.Trash) {
		await assertWritable(root);
		const directory = path.join(root, BIN_NAME);
		const marker = path.join(directory, BIN_MARKER);
		try {
			await fs.access(marker);
		} catch {
			try {
				await fs.mkdir(directory);
				await fs.writeFile(marker, "Traxer BIN folder\n");
			} catch {
				throw new Error("BIN-Ordner existiert bereits und gehört nicht zu Traxer");
			}
		}
		await assertWritable(directory);
		return { directory, folder: null };
	}
	if (target.kind === MoveTargetKind.AbsoluteFolder) {
		const sources = await listSources();
		const roots = sources
			.filter((node) => node.selectable && node.path.startsWith("/"))
			.map((node) => node.path);
		const resolved = resolveReveal({ kind: "folder", path: target.path }, roots, new Map());
		const directory = resolved.absolute;
		if (!(await fs.stat(directory)).isDirectory()) throw new Error("Ziel ist kein Ordner");
		await assertWritable(directory);
		const folder: FolderNode = {
			id: directory,
			parentId: null,
			name: path.basename(directory),
			path: directory,
			depth: 0,
			trackCount: 0,
		};
		return { directory, folder };
	}
	if (target.kind === MoveTargetKind.ExistingFolder) {
		const node = ctx.walk.folders.find((item) => item.id === target.folderId);
		if (!node) throw new Error("Zielordner nicht gefunden");
		const directory = path.join(root, node.path);
		if (!insideRoot(root, directory)) throw new Error("Zielpfad ausserhalb der Quelle");
		await assertWritable(directory);
		return { directory, folder: node };
	}
	if (target.parentPath) {
		const sources = await listSources();
		const roots = sources
			.filter((node) => node.selectable && node.path.startsWith("/"))
			.map((node) => node.path);
		const parentAbs = resolveReveal(
			{ kind: "folder", path: target.parentPath },
			roots,
			new Map(),
		).absolute;
		await assertWritable(parentAbs);
		const name = sanitizeFolderName(target.name);
		const directory = path.join(parentAbs, name);
		if (existsSync(directory)) throw new Error(`Ordner existiert bereits: ${directory}`);
		await fs.mkdir(directory);
		const folder: FolderNode = {
			id: directory,
			parentId: null,
			name,
			path: directory,
			depth: 0,
			trackCount: 0,
		};
		return { directory, folder };
	}
	const parent = ctx.walk.folders.find((item) => item.id === target.parentFolderId);
	if (!parent) throw new Error("Überordner nicht gefunden");
	const parentAbs = path.join(root, parent.path);
	if (!insideRoot(root, parentAbs)) throw new Error("Überordner ausserhalb der Quelle");
	await assertWritable(parentAbs);
	const name = sanitizeFolderName(target.name);
	const directory = path.join(parentAbs, name);
	if (!insideRoot(root, directory)) throw new Error("Pfad ausserhalb der Quelle");
	await fs.mkdir(directory);
	const relative = parent.path === "." ? name : `${parent.path}/${name}`;
	const folder: FolderNode = {
		id: relative,
		parentId: parent.id,
		name,
		path: relative,
		depth: parent.depth + 1,
		trackCount: 0,
	};
	return { directory, folder };
}

/** Create a destination folder without moving any track. Reuses the same validated target resolution. */
export async function createFolder(
	ctx: MoveContext,
	parentFolderId: string,
	name: string,
	parentPath?: string,
): Promise<MutationResult> {
	const { folder } = await resolveTarget(ctx, {
		kind: MoveTargetKind.CreateFolder,
		parentFolderId,
		name,
		parentPath,
	});
	ctx.walk = await walkLibrary(ctx.root, ctx.source);
	return { receipts: [], folder, snapshot: snapshotFrom(ctx.walk, ctx.source) };
}

/** One `trash` call for the whole batch; null means the OS Trash is unavailable. */
async function trashTracks(
	ctx: MoveContext,
	trackIds: readonly string[],
): Promise<MutationResult | null> {
	const root = await fs.realpath(path.resolve(ctx.root));
	const sources: string[] = [];
	for (const trackId of trackIds) {
		const source = ctx.walk.index.get(trackId);
		if (!source) throw new Error(`Track nicht gefunden: ${trackId}`);
		const realSource = await fs.realpath(source);
		if (!insideRoot(root, realSource)) throw new Error("Quelldatei ausserhalb der Quelle");
		sources.push(realSource);
	}
	const destinations = await tryTrashFiles(sources);
	if (!destinations) return null;
	const receipts: MoveReceipt[] = [];
	for (let index = 0; index < sources.length; index += 1) {
		const source = sources[index];
		const destination = destinations[index];
		const trackId = trackIds[index];
		if (!source || !destination || !trackId) {
			throw new Error("Papierkorb-Receipt unvollständig");
		}
		receipts.push({
			trackId,
			from: path.relative(root, source),
			to: destination,
			provider: ProviderId.Http,
		});
	}
	recordMove(receipts, root);
	ctx.walk = await walkLibrary(root, ctx.source);
	return { receipts, folder: null, snapshot: snapshotFrom(ctx.walk, ctx.source) };
}

export async function applyMove(ctx: MoveContext, plan: MovePlan): Promise<MutationResult> {
	if (plan.trackIds.length === 0) throw new Error("Keine Tracks ausgewählt");
	// The marked BIN folder is only a visible fallback when the OS Trash is
	// genuinely unavailable (older macOS / other platforms / failed trash call).
	if (plan.target.kind === MoveTargetKind.Trash) {
		const trashed = await trashTracks(ctx, plan.trackIds);
		if (trashed) return trashed;
	}
	const { directory, folder } = await resolveTarget(ctx, plan.target);
	const root = await fs.realpath(path.resolve(ctx.root));
	const receipts: MoveReceipt[] = [];
	for (const trackId of plan.trackIds) {
		const source = ctx.walk.index.get(trackId);
		if (!source) throw new Error(`Track nicht gefunden: ${trackId}`);
		const realSource = await fs.realpath(source);
		if (!insideRoot(root, realSource)) throw new Error("Quelldatei ausserhalb der Quelle");
		const destination = await uniqueDestination(directory, path.basename(source));
		await fs.rename(source, destination);
		receipts.push({
			trackId,
			from: path.relative(root, realSource),
			to: path.relative(root, destination).startsWith("..")
				? destination
				: path.relative(root, destination),
			provider: ProviderId.Http,
		});
	}
	recordMove(receipts, root);
	ctx.walk = await walkLibrary(root, ctx.source);
	return { receipts, folder, snapshot: snapshotFrom(ctx.walk, ctx.source) };
}

export async function undoMoves(
	ctx: MoveContext,
	receipts: readonly MoveReceipt[],
): Promise<MutationResult> {
	const root = await fs.realpath(path.resolve(ctx.root));
	for (const receipt of receipts) {
		let source = path.resolve(root, receipt.to);
		const destination = path.resolve(root, receipt.from);
		if (path.isAbsolute(receipt.to)) {
			if (isInOsTrash(receipt.to, homedir(), VOLUMES_DIR)) {
				source = receipt.to;
			} else {
				const sources = await listSources();
				const roots = sources
					.filter((node) => node.selectable && node.path.startsWith("/"))
					.map((node) => node.path);
				source = resolveReveal({ kind: "folder", path: receipt.to }, roots, new Map()).absolute;
			}
		}
		if (!insideRoot(root, source) && !path.isAbsolute(receipt.to)) {
			throw new Error("Undo-Pfad ausserhalb der Quelle");
		}
		if (!insideRoot(root, destination)) throw new Error("Undo-Pfad ausserhalb der Quelle");
		await fs.mkdir(path.dirname(destination), { recursive: true });
		await fs.rename(source, destination);
	}
	forgetMoveReceipts(receipts, root);
	ctx.walk = await walkLibrary(root, ctx.source);
	return { receipts: [], folder: null, snapshot: snapshotFrom(ctx.walk, ctx.source) };
}
