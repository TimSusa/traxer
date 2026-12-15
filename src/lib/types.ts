import type { MoveTargetKind } from "./enums";
import type { WorkspaceState } from "./workspace-state";
import type {
	Decision,
	DeferredStatus,
	EventKind,
	OrganizeMode,
	ProviderId,
	Requirement,
	SourceNodeKind,
} from "./enums";

export interface Track {
	readonly id: string;
	readonly name: string;
	readonly sizeBytes: number;
	readonly durationSec: number | null;
	readonly folderId: string;
	readonly relPath: string;
}

export interface AudioSource {
	readonly url: string;
	readonly label: string;
}

export interface FolderNode {
	readonly id: string;
	readonly parentId: string | null;
	readonly name: string;
	readonly path: string;
	readonly depth: number;
	readonly trackCount: number;
}

export interface SourceNode {
	readonly id: string;
	readonly name: string;
	readonly kind: SourceNodeKind;
	readonly path: string;
	readonly parentId: string | null;
	readonly depth: number;
	readonly selectable: boolean;
	readonly expandable: boolean;
	readonly detail: string;
}

export interface SourceInfo {
	readonly id: string;
	readonly name: string;
	readonly path: string;
	readonly kind: SourceNodeKind;
}

export interface LibrarySnapshot {
	readonly source: SourceInfo | null;
	readonly folders: readonly FolderNode[];
	readonly tracks: readonly Track[];
	readonly truncated?: boolean;
}

export interface ScanProgress {
	readonly scannedDirs: number;
	readonly tracks: number;
	readonly folders: number;
}

export interface ScanTicket {
	readonly scanId: string;
	readonly status: "scanning";
}

export interface ScanDone {
	readonly snapshot: LibrarySnapshot;
}

export interface MoveReceipt {
	readonly trackId: string;
	readonly from: string;
	readonly to: string;
	readonly provider: ProviderId;
}

export type MoveTarget =
	| { readonly kind: typeof MoveTargetKind.Trash }
	| { readonly kind: typeof MoveTargetKind.ExistingFolder; readonly folderId: string }
	| { readonly kind: typeof MoveTargetKind.AbsoluteFolder; readonly path: string }
	| {
			readonly kind: typeof MoveTargetKind.CreateFolder;
			readonly parentFolderId: string;
			readonly name: string;
			readonly parentPath?: string | undefined;
	  };

export interface MovePlan {
	readonly trackIds: readonly string[];
	readonly target: MoveTarget;
}

export interface OrganizeDraft {
	readonly mode: OrganizeMode;
	readonly target: MoveTarget;
}

export interface MutationResult {
	readonly receipts: readonly MoveReceipt[];
	readonly folder: FolderNode | null;
	readonly snapshot: LibrarySnapshot;
}

export interface OrganizeResult extends MutationResult {
	readonly movedTrackIds: readonly string[];
}

export type RevealTarget =
	| { readonly kind: "track"; readonly trackId: string }
	| { readonly kind: "folder"; readonly path: string };

export interface MoveOrigin {
	readonly trackId: string;
	readonly fromAbsolute: string;
	readonly toAbsolute: string;
}

export interface WorkspaceResult {
	readonly state: WorkspaceState | null;
}

export interface FavoriteStatusResult {
	readonly statuses: Record<string, boolean>;
}

export interface FolderTrack {
	readonly name: string;
	readonly sizeBytes: number;
	/** Set when this file was moved here by Traxer; enables per-item undo. */
	readonly origin: MoveOrigin | null;
}

export interface RestoreFileResult {
	readonly snapshot: LibrarySnapshot;
	readonly trackId: string;
}

export interface DiscardFileResult {
	readonly snapshot: LibrarySnapshot;
	readonly removedPath: string;
}

export interface FolderInfo {
	readonly count: number;
	readonly tracks: readonly FolderTrack[];
}

export interface DurationResult {
	readonly durationSec: number | null;
}

export interface RevealResult {
	readonly path: string;
	readonly kind: "file" | "folder";
}

export interface BrowseResult {
	readonly nodes: readonly SourceNode[];
	readonly total: number;
	readonly truncated: boolean;
	readonly parentId: string;
}

export interface SourceProvider {
	readonly id: ProviderId;
	readonly label: string;
	listSources(): Promise<readonly SourceNode[]>;
	browse(path: string, query: string, parentId: string): Promise<BrowseResult>;
	selectSource(
		selection: { id: string } | { path: string },
		onProgress?: (progress: ScanProgress) => void,
	): Promise<LibrarySnapshot>;
	loadLibrary(): Promise<LibrarySnapshot>;
	mediaUrl(track: Track): string;
	audioFor(track: Track): AudioSource;
	trashTrack(track: Track): Promise<MutationResult>;
	restore(receipt: MoveReceipt): Promise<MutationResult>;
	organize(draft: OrganizeDraft, trackIds: readonly string[]): Promise<OrganizeResult>;
	folderInfo(path: string): Promise<FolderInfo>;
	restoreFile(origin: MoveOrigin): Promise<RestoreFileResult>;
	favoriteStatus(paths: readonly string[]): Promise<FavoriteStatusResult>;
	loadWorkspace(): Promise<WorkspaceResult>;
	saveWorkspace(state: WorkspaceState): Promise<void>;
	discardFile(folderPath: string, name: string): Promise<DiscardFileResult>;
	duration(trackId: string): Promise<DurationResult>;
	createFolder(parentFolderId: string, name: string, parentPath?: string): Promise<MutationResult>;
	reveal(target: RevealTarget): Promise<RevealResult>;
	moves(): readonly MoveReceipt[];
	trashedIds(): readonly string[];
}

export interface DecisionRecord {
	readonly trackId: string;
	readonly decision: Decision;
	readonly receipt: MoveReceipt | null;
}

export interface LibraryState {
	readonly tracks: readonly Track[];
	readonly decisions: Record<string, Decision>;
	readonly heard: readonly string[];
	readonly history: readonly DecisionRecord[];
}

export interface Stats {
	readonly total: number;
	readonly heard: number;
	readonly positive: number;
	readonly negative: number;
	readonly unheard: number;
}

export interface AppEvent {
	readonly seq: number;
	readonly kind: EventKind;
	readonly detail: string;
	readonly provider: ProviderId;
}

export interface DeferredItem {
	readonly id: string;
	readonly question: string;
	readonly missing: readonly Requirement[];
	readonly status: DeferredStatus;
}
