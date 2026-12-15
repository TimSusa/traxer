import { FolderId } from "./enums";
import { descendantsIn, folderIn } from "./organize";
import type { FolderNode, Track } from "./types";

export function tracksInFolder(
	tracks: readonly Track[],
	folderId: string,
	nodes: readonly FolderNode[],
): readonly Track[] {
	if (folderId === FolderId.All) return tracks;
	if (!folderIn(nodes, folderId)) return [];
	const allowed = new Set([folderId, ...descendantsIn(nodes, folderId)]);
	return tracks.filter((track) => allowed.has(track.folderId));
}
