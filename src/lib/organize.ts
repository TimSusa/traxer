import type { FolderNode, MovePlan, OrganizeDraft } from "./types";

export function folderIn(nodes: readonly FolderNode[], id: string): FolderNode | null {
	return nodes.find((node) => node.id === id) ?? null;
}

export function childrenIn(nodes: readonly FolderNode[], parentId: string): readonly FolderNode[] {
	return nodes.filter((node) => node.parentId === parentId);
}

export function descendantsIn(nodes: readonly FolderNode[], id: string): readonly string[] {
	return childrenIn(nodes, id).flatMap((child) => [child.id, ...descendantsIn(nodes, child.id)]);
}

export function buildOrganizePlan(draft: OrganizeDraft, trackIds: readonly string[]): MovePlan {
	return { trackIds: [...trackIds], target: draft.target };
}
