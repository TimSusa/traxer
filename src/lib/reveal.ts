import path from "node:path";

export type RevealRequest =
	| { readonly kind: "track"; readonly trackId: string }
	| { readonly kind: "folder"; readonly path: string };

export interface RevealResolution {
	readonly absolute: string;
	readonly kind: "file" | "folder";
}

export function insideRoot(root: string, target: string): boolean {
	const resolvedRoot = path.resolve(root);
	const resolvedTarget = path.resolve(target);
	return resolvedTarget === resolvedRoot || resolvedTarget.startsWith(resolvedRoot + path.sep);
}

/** Resolve a reveal request against the selectable source roots; never accept arbitrary paths. */
export function resolveReveal(
	request: RevealRequest,
	roots: readonly string[],
	trackIndex: ReadonlyMap<string, string>,
): RevealResolution {
	const absolute =
		request.kind === "track" ? trackIndex.get(request.trackId) : path.resolve(request.path);
	if (!absolute) throw new Error("Track oder Pfad nicht gefunden");
	const resolved = path.resolve(absolute);
	if (!roots.some((root) => insideRoot(root, resolved))) {
		throw new Error("Pfad ausserhalb einer Datenquelle");
	}
	return { absolute: resolved, kind: request.kind === "track" ? "file" : "folder" };
}

export function revealArgs(resolution: RevealResolution): readonly string[] {
	if (resolution.kind === "file") return ["-R", resolution.absolute];
	return [resolution.absolute];
}

/** OS-specific command for "Reveal in Finder / Explorer / file manager". */
export function revealInvocation(
	resolution: RevealResolution,
	platform: string,
): { readonly command: string; readonly args: readonly string[] } {
	if (platform === "win32") {
		return { command: "explorer", args: [`/select,${resolution.absolute}`] };
	}
	if (platform === "darwin") {
		return { command: "open", args: revealArgs(resolution) };
	}
	return { command: "xdg-open", args: [resolution.absolute] };
}
