import type { Dirent } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { FolderId } from "../src/lib/enums.ts";
import { isAudioFile } from "../src/lib/track.ts";
import type { FolderNode, LibrarySnapshot, SourceInfo, Track } from "../src/lib/types.ts";
import { MAX_WALK_DEPTH, MAX_WALK_DIRS, MAX_WALK_FILES } from "./config.ts";

export interface WalkProgress {
	readonly scannedDirs: number;
	readonly tracks: number;
	readonly folders: number;
}

export interface WalkResult {
	readonly folders: readonly FolderNode[];
	readonly tracks: readonly Track[];
	readonly index: ReadonlyMap<string, string>;
	readonly truncated: boolean;
}

export function insideRoot(root: string, target: string): boolean {
	const resolvedRoot = path.resolve(root);
	const resolvedTarget = path.resolve(target);
	return resolvedTarget === resolvedRoot || resolvedTarget.startsWith(resolvedRoot + path.sep);
}

export function parentFolderId(relative: string): string {
	const parent = path.posix.dirname(relative);
	return parent === "." ? FolderId.All : parent;
}

export function folderDepth(relative: string): number {
	return relative === "." ? 0 : relative.split("/").length;
}

async function wavDuration(filePath: string): Promise<number | null> {
	if (!filePath.toLowerCase().endsWith(".wav")) return null;
	const handle = await fs.open(filePath, "r");
	try {
		const buffer = Buffer.alloc(64 * 1024);
		const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
		if (bytesRead < 44 || buffer.toString("ascii", 0, 4) !== "RIFF") return null;
		const audioFormat = buffer.readUInt16LE(20);
		const channels = buffer.readUInt16LE(22);
		const sampleRate = buffer.readUInt32LE(24);
		const byteRate = buffer.readUInt32LE(28);
		const bitsPerSample = buffer.readUInt16LE(34);
		if (audioFormat !== 1 || channels < 1 || sampleRate < 1 || byteRate < 1 || bitsPerSample < 1) {
			return null;
		}
		let offset = 12;
		while (offset + 8 <= bytesRead) {
			const chunkId = buffer.toString("ascii", offset, offset + 4);
			const chunkSize = buffer.readUInt32LE(offset + 4);
			if (chunkId === "data") return chunkSize / byteRate;
			offset += 8 + chunkSize + (chunkSize % 2);
		}
		return null;
	} finally {
		await handle.close();
	}
}

export async function walkLibrary(
	root: string,
	source: SourceInfo,
	onProgress?: (progress: WalkProgress) => void,
): Promise<WalkResult> {
	const absoluteRoot = path.resolve(root);
	const folders: FolderNode[] = [
		{
			id: FolderId.All,
			parentId: null,
			name: source.name,
			path: ".",
			depth: 0,
			trackCount: 0,
		},
	];
	const tracks: Track[] = [];
	const index = new Map<string, string>();
	const counts = new Map<string, number>();
	let visitedDirs = 0;

	async function walk(relativeDir: string, depth: number): Promise<void> {
		if (
			depth > MAX_WALK_DEPTH ||
			tracks.length >= MAX_WALK_FILES ||
			folders.length >= MAX_WALK_DIRS
		)
			return;
		visitedDirs += 1;
		if (visitedDirs > MAX_WALK_DIRS) return;
		onProgress?.({
			scannedDirs: visitedDirs,
			tracks: tracks.length,
			folders: folders.length,
		});
		const absoluteDir = path.join(absoluteRoot, relativeDir);
		let entries: Dirent[];
		try {
			entries = await fs.readdir(absoluteDir, { withFileTypes: true });
		} catch {
			return;
		}
		for (const entry of entries) {
			if (entry.name.startsWith(".") || entry.isSymbolicLink()) continue;
			const relative = relativeDir === "." ? entry.name : `${relativeDir}/${entry.name}`;
			const absolute = path.join(absoluteRoot, relative);
			if (entry.isDirectory()) {
				if (folders.length >= MAX_WALK_DIRS) return;
				folders.push({
					id: relative,
					parentId: parentFolderId(relative),
					name: entry.name,
					path: relative,
					depth: folderDepth(relative),
					trackCount: 0,
				});
				await walk(relative, depth + 1);
			} else if (entry.isFile() && isAudioFile(entry.name)) {
				if (tracks.length >= MAX_WALK_FILES) return;
				const stat = await fs.stat(absolute);
				const folderId = parentFolderId(relative);
				const id = `ino-${stat.ino}`;
				tracks.push({
					id,
					name: entry.name,
					sizeBytes: stat.size,
					durationSec: await wavDuration(absolute),
					folderId,
					relPath: relative,
				});
				index.set(id, absolute);
				counts.set(folderId, (counts.get(folderId) ?? 0) + 1);
			}
		}
	}

	await walk(".", 0);
	const withCounts = folders.map((folder) => ({
		...folder,
		trackCount: folder.id === FolderId.All ? tracks.length : (counts.get(folder.id) ?? 0),
	}));
	return {
		folders: withCounts,
		tracks,
		index,
		truncated: tracks.length >= MAX_WALK_FILES || folders.length >= MAX_WALK_DIRS,
	};
}

export function snapshotFrom(result: WalkResult, source: SourceInfo): LibrarySnapshot {
	return { source, folders: result.folders, tracks: result.tracks, truncated: result.truncated };
}
