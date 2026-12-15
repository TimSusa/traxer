import { FolderId } from "./enums";
import type { FolderNode } from "./types";

/** Real destination folders, virtual root excluded, stable alphabetical order. */
export type TargetChoice = { kind: "keep" } | { kind: "auto"; path: string } | { kind: "ask" };

/** The row's + button: no target keeps, one target moves, several targets ask. */
export function resolveTargetChoice(targets: readonly string[]): TargetChoice {
	if (targets.length === 0) return { kind: "keep" };
	if (targets.length === 1 && targets[0]) return { kind: "auto", path: targets[0] };
	return { kind: "ask" };
}

export function sourcePathFromId(id: string): string | null {
	return id.startsWith("dir:") ? id.slice(4) : null;
}

export function targetFolders(folders: readonly FolderNode[]): readonly FolderNode[] {
	return folders
		.filter((folder) => folder.id !== FolderId.All)
		.slice()
		.sort((left, right) => left.name.localeCompare(right.name, "de"));
}
