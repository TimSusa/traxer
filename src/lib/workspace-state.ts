import { Locale } from "./enums";

export const WORKSPACE_STORAGE_KEY = "traxer.workspace.v1";

export interface WorkspaceState {
	readonly sourcePath: string | null;
	readonly targetPath: string | null;
	/** Absolute destination folders chosen by the user; empty until one is picked. */
	readonly targets: readonly string[];
	/** Expanded node ids of the left source tree, so a reload lands in the same place. */
	readonly expandedSources: readonly string[];
	/** Destination folders expanded to show their tracks; default: all collapsed. */
	readonly expandedTargets: readonly string[];
	readonly locale: Locale;
	/** Starred source folders, checked for availability on load. */
	readonly favorites: readonly string[];
}

export const EMPTY_WORKSPACE: WorkspaceState = {
	sourcePath: null,
	targetPath: null,
	targets: [],
	expandedSources: ["host"],
	expandedTargets: [],
	favorites: [],
	locale: Locale.De,
};

function browserStorage(): Storage | null {
	try {
		return typeof localStorage === "undefined" ? null : localStorage;
	} catch {
		return null;
	}
}

/** Pure normaliser — shared by localStorage and the host-side JSON store. */
export function parseWorkspace(raw: unknown): WorkspaceState {
	if (!raw || typeof raw !== "object") return EMPTY_WORKSPACE;
	try {
		const parsed = raw as Partial<WorkspaceState>;
		const sourcePath = typeof parsed.sourcePath === "string" ? parsed.sourcePath : null;
		const targetPath = typeof parsed.targetPath === "string" ? parsed.targetPath : null;
		const targets = Array.isArray(parsed.targets)
			? parsed.targets.filter((entry): entry is string => typeof entry === "string")
			: targetPath
				? [targetPath]
				: [];
		const expandedSources = Array.isArray(parsed.expandedSources)
			? parsed.expandedSources.filter((entry): entry is string => typeof entry === "string")
			: ["host"];
		const expandedTargets = Array.isArray(parsed.expandedTargets)
			? parsed.expandedTargets.filter((entry): entry is string => typeof entry === "string")
			: [];
		const locale: Locale = parsed.locale === Locale.En ? Locale.En : Locale.De;
		const favorites = Array.isArray(parsed.favorites)
			? parsed.favorites.filter((entry): entry is string => typeof entry === "string")
			: [];
		return { sourcePath, targetPath, targets, expandedSources, expandedTargets, favorites, locale };
	} catch {
		return EMPTY_WORKSPACE;
	}
}

export function loadWorkspaceState(storage: Storage | null = browserStorage()): WorkspaceState {
	if (!storage) return EMPTY_WORKSPACE;
	try {
		const raw = storage.getItem(WORKSPACE_STORAGE_KEY);
		if (!raw) return EMPTY_WORKSPACE;
		return parseWorkspace(JSON.parse(raw));
	} catch {
		return EMPTY_WORKSPACE;
	}
}

export function saveWorkspaceState(
	state: WorkspaceState,
	storage: Storage | null = browserStorage(),
): void {
	if (!storage) return;
	try {
		storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
	} catch {
		// storage may be disabled or full; persistence is best-effort
	}
}
