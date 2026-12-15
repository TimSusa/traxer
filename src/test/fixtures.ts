import { FolderId, SourceNodeKind } from "../lib/enums";
import type { FolderNode, SourceNode, Track } from "../lib/types";

export function makeTrack(overrides: Partial<Track> = {}): Track {
	return {
		id: "ino-1",
		name: "Demo.wav",
		sizeBytes: 1024,
		durationSec: 1,
		folderId: FolderId.All,
		relPath: "Demo.wav",
		...overrides,
	};
}

export function makeSource(overrides: Partial<SourceNode> = {}): SourceNode {
	return {
		id: "dir:/Volumes/Test",
		name: "Test",
		kind: SourceNodeKind.Volume,
		path: "/Volumes/Test",
		parentId: "group-volumes",
		depth: 2,
		selectable: true,
		expandable: true,
		detail: "exfat",
		...overrides,
	};
}

export function makeFolder(overrides: Partial<FolderNode> = {}): FolderNode {
	return {
		id: FolderId.All,
		parentId: null,
		name: "Alle Dateien",
		path: ".",
		depth: 0,
		trackCount: 0,
		...overrides,
	};
}
