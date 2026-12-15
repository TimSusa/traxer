import { MaxTreeRows, SourceNodeKind } from "./enums";
import type { FolderNode, SourceNode } from "./types";

export interface TreeRow<T> {
	readonly node: T;
	readonly depth: number;
}

export interface TreeView<T> {
	readonly rows: readonly TreeRow<T>[];
	readonly hidden: number;
}

export function isBrowsable(node: SourceNode): boolean {
	if (node.kind === SourceNodeKind.Host || node.kind === SourceNodeKind.Group) return false;
	return node.expandable && node.path.startsWith("/") && node.path !== "/";
}

export function flattenSources(
	sources: readonly SourceNode[],
	expanded: readonly string[],
	children: Readonly<Record<string, readonly SourceNode[]>>,
): TreeView<SourceNode> {
	const rows: TreeRow<SourceNode>[] = [];
	let hidden = 0;
	const visited = new Set<string>();
	const staticChildren = new Map<string | null, SourceNode[]>();
	for (const node of sources) {
		const bucket = staticChildren.get(node.parentId) ?? [];
		bucket.push(node);
		staticChildren.set(node.parentId, bucket);
	}
	const host = sources.find((node) => node.id === "host");
	if (host) rows.push({ node: host, depth: 0 });
	const childrenOf = (parentId: string): readonly SourceNode[] => [
		...(staticChildren.get(parentId) ?? []),
		...(children[parentId] ?? []),
	];
	const visit = (parentId: string, depth: number): void => {
		if (visited.has(parentId)) return;
		visited.add(parentId);
		for (const node of childrenOf(parentId)) {
			if (rows.length >= MaxTreeRows) {
				hidden += 1;
				continue;
			}
			rows.push({ node, depth });
			if (expanded.includes(node.id)) visit(node.id, depth + 1);
		}
	};
	if (host) visit(host.id, 1);
	return { rows, hidden };
}

export function flattenFolders(
	folders: readonly FolderNode[],
	collapsed: readonly string[],
): TreeView<FolderNode> {
	const rows: TreeRow<FolderNode>[] = [];
	let hidden = 0;
	const visited = new Set<string | null>();
	const byParent = new Map<string | null, FolderNode[]>();
	for (const node of folders) {
		const bucket = byParent.get(node.parentId) ?? [];
		bucket.push(node);
		byParent.set(node.parentId, bucket);
	}
	const visit = (parentId: string | null, depth: number): void => {
		if (visited.has(parentId)) return;
		visited.add(parentId);
		for (const node of byParent.get(parentId) ?? []) {
			if (rows.length >= MaxTreeRows) {
				hidden += 1;
				continue;
			}
			rows.push({ node, depth });
			if (!collapsed.includes(node.id)) visit(node.id, depth + 1);
		}
	};
	visit(null, 0);
	return { rows, hidden };
}
