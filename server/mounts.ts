import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { SourceNodeKind } from "../src/lib/enums.ts";
import type { BrowseResult, SourceInfo, SourceNode } from "../src/lib/types.ts";
import { BROWSE_LIMIT, DEMO_ROOT, NETWORK_FS_TYPES, VOLUMES_DIR } from "./config.ts";
import { insideRoot } from "./walk.ts";

interface MountRecord {
	readonly path: string;
	readonly fsType: string;
}

export function parseMountOutput(output: string): readonly MountRecord[] {
	const records: MountRecord[] = [];
	for (const line of output.split("\n")) {
		const match = / on (.+?) \(([^,)]+)/.exec(line);
		if (!match?.[1] || !match[2]) continue;
		records.push({ path: match[1], fsType: match[2].trim() });
	}
	return records;
}

function isNetworkFs(fsType: string): boolean {
	return (NETWORK_FS_TYPES as readonly string[]).includes(fsType);
}

function nodeIdFor(absolute: string): string {
	return `dir:${absolute}`;
}

export async function listSources(): Promise<readonly SourceNode[]> {
	let mountOutput = "";
	try {
		mountOutput = execFileSync("mount", { encoding: "utf8" });
	} catch {
		mountOutput = "";
	}
	const mounts = parseMountOutput(mountOutput);
	const nodes: SourceNode[] = [
		{
			id: "host",
			name: "Dieser Mac",
			kind: SourceNodeKind.Host,
			path: "/",
			parentId: null,
			depth: 0,
			selectable: false,
			expandable: true,
			detail: os.hostname(),
		},
		{
			id: "group-volumes",
			name: "Speicher / Volumes",
			kind: SourceNodeKind.Group,
			path: VOLUMES_DIR,
			parentId: "host",
			depth: 1,
			selectable: false,
			expandable: true,
			detail: "Angeschlossene Laufwerke",
		},
		{
			id: "group-network",
			name: "Netzwerk",
			kind: SourceNodeKind.Group,
			path: "",
			parentId: "host",
			depth: 1,
			selectable: false,
			expandable: true,
			detail: "Eingebundene Freigaben",
		},
		{
			id: "group-local",
			name: "Weitere Ordner",
			kind: SourceNodeKind.Group,
			path: "",
			parentId: "host",
			depth: 1,
			selectable: false,
			expandable: true,
			detail: "Lokale Ordner",
		},
		{
			id: nodeIdFor(os.homedir()),
			name: "Persönlicher Ordner",
			kind: SourceNodeKind.Local,
			path: os.homedir(),
			parentId: "group-local",
			depth: 2,
			selectable: true,
			expandable: true,
			detail: os.homedir(),
		},
	];

	try {
		await fs.access(DEMO_ROOT);
		nodes.push({
			id: nodeIdFor(DEMO_ROOT),
			name: "Demo-Bibliothek",
			kind: SourceNodeKind.Local,
			path: DEMO_ROOT,
			parentId: "group-local",
			depth: 2,
			selectable: true,
			expandable: true,
			detail: DEMO_ROOT,
		});
	} catch {
		// no fixture present
	}

	const seenMounts = new Set<string>();
	try {
		const entries = await fs.readdir(VOLUMES_DIR, { withFileTypes: true });
		for (const entry of entries) {
			if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
			const full = path.join(VOLUMES_DIR, entry.name);
			seenMounts.add(full);
			const record = mounts.find((item) => item.path === full);
			const network = record ? isNetworkFs(record.fsType) : false;
			const isLink = entry.isSymbolicLink();
			nodes.push({
				id: nodeIdFor(full),
				name: entry.name,
				kind: network ? SourceNodeKind.Network : SourceNodeKind.Volume,
				path: full,
				parentId: network ? "group-network" : "group-volumes",
				depth: 2,
				selectable: !isLink,
				expandable: !isLink,
				detail: isLink ? "Symlink — nicht auswählbar" : (record?.fsType ?? "lokal"),
			});
		}
	} catch {
		// /Volumes not readable
	}

	for (const record of mounts) {
		if (!isNetworkFs(record.fsType) || seenMounts.has(record.path)) continue;
		nodes.push({
			id: nodeIdFor(record.path),
			name: path.basename(record.path),
			kind: SourceNodeKind.Network,
			path: record.path,
			parentId: "group-network",
			depth: 2,
			selectable: true,
			expandable: true,
			detail: record.fsType,
		});
	}
	return nodes;
}

export async function browseFolders(
	requestedPath: string,
	query = "",
	parentId = "",
): Promise<BrowseResult> {
	const sources = await listSources();
	const roots = sources.filter((node) => node.selectable).map((node) => path.resolve(node.path));
	const resolved = path.resolve(requestedPath);
	const allowed = roots.some((root) => resolved === root || resolved.startsWith(root + path.sep));
	if (!allowed) throw new Error("Pfad ausserhalb einer auswählbaren Quelle");
	const stat = await fs.stat(resolved);
	if (!stat.isDirectory()) throw new Error("Pfad ist kein Ordner");
	const entries = await fs.readdir(resolved, { withFileTypes: true });
	const directories = entries.filter(
		(entry) => entry.isDirectory() && !entry.isSymbolicLink() && !entry.name.startsWith("."),
	);
	const needle = query.trim().toLowerCase();
	const matching = needle
		? directories.filter((entry) => entry.name.toLowerCase().includes(needle))
		: directories;
	const sorted = [...matching].sort((a, b) =>
		a.name.localeCompare(b.name, "de", { sensitivity: "base" }),
	);
	const shown = sorted.slice(0, BROWSE_LIMIT);
	const nodes: SourceNode[] = shown.map((entry) => {
		const absolute = path.join(resolved, entry.name);
		return {
			id: nodeIdFor(absolute),
			name: entry.name,
			kind: SourceNodeKind.Local,
			path: absolute,
			parentId: parentId || nodeIdFor(path.dirname(resolved)),
			depth: 0,
			selectable: true,
			expandable: true,
			detail: "Ordner",
		};
	});
	return {
		nodes,
		total: directories.length,
		truncated: sorted.length > BROWSE_LIMIT,
		parentId,
	};
}

export async function resolveSource(
	selection: { id: string } | { path: string },
): Promise<SourceInfo> {
	const sources = await listSources();
	let requested: string;
	if ("path" in selection) {
		requested = path.resolve(selection.path);
	} else if (selection.id.startsWith("dir:")) {
		requested = path.resolve(selection.id.slice(4));
	} else {
		const node = sources.find((item) => item.id === selection.id && item.selectable);
		if (!node) throw new Error("Quelle nicht gefunden oder nicht auswählbar");
		return { id: node.id, name: node.name, path: node.path, kind: node.kind };
	}
	const roots = sources.filter((node) => node.selectable).map((node) => path.resolve(node.path));
	const root = roots.find((item) => requested === item || requested.startsWith(item + path.sep));
	if (!root || !insideRoot(root, requested)) throw new Error("Pfad liegt ausserhalb einer Quelle");
	const stat = await fs.stat(requested);
	if (!stat.isDirectory()) throw new Error("Pfad ist kein Ordner");
	return {
		id: `dir:${requested}`,
		name: path.basename(requested) || requested,
		path: requested,
		kind: SourceNodeKind.Local,
	};
}
