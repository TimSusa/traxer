export const Decision = { Keep: "keep", Reject: "reject" } as const;
export type Decision = (typeof Decision)[keyof typeof Decision];

export const SwipeDirection = { Left: "left", Right: "right" } as const;
export type SwipeDirection = (typeof SwipeDirection)[keyof typeof SwipeDirection];

export const TrackStatus = {
	Unheard: "unheard",
	Heard: "heard",
	HeardPositive: "heard-positive",
	HeardNegative: "heard-negative",
} as const;
export type TrackStatus = (typeof TrackStatus)[keyof typeof TrackStatus];

export const ProviderId = { Http: "http" } as const;
export type ProviderId = (typeof ProviderId)[keyof typeof ProviderId];

export const SourceNodeKind = {
	Host: "host",
	Group: "group",
	Volume: "volume",
	Network: "network",
	Local: "local",
} as const;
export type SourceNodeKind = (typeof SourceNodeKind)[keyof typeof SourceNodeKind];

export const NavigationDirection = { Up: "up", Down: "down" } as const;
export type NavigationDirection = (typeof NavigationDirection)[keyof typeof NavigationDirection];

export const Locale = {
	De: "de",
	En: "en",
} as const;
export type Locale = (typeof Locale)[keyof typeof Locale];

export const OrganizeMode = {
	CreateFolder: "create-folder",
	MoveToExisting: "move-to-existing",
} as const;
export type OrganizeMode = (typeof OrganizeMode)[keyof typeof OrganizeMode];

export const MoveTargetKind = {
	Trash: "trash",
	ExistingFolder: "existing-folder",
	CreateFolder: "create-folder",
	AbsoluteFolder: "absolute-folder",
} as const;
export type MoveTargetKind = (typeof MoveTargetKind)[keyof typeof MoveTargetKind];

export const FolderId = { All: "all" } as const;
export type FolderId = (typeof FolderId)[keyof typeof FolderId];

export const EventKind = {
	SourceConnected: "source-connected",
	SourceSelected: "source-selected",
	TrackSelected: "track-selected",
	PlaybackStarted: "playback-started",
	PlaybackStopped: "playback-stopped",
	SwipeLeft: "swipe-left",
	SwipeRight: "swipe-right",
	Trashed: "trashed",
	Undo: "undo",
	ProviderPing: "provider-ping",
	FolderSelected: "folder-selected",
	SidebarToggled: "sidebar-toggled",
	SelectionChanged: "selection-changed",
	ContextMenuOpened: "context-menu-opened",
	FolderCreated: "folder-created",
	TracksMoved: "tracks-moved",
	TrackNavigated: "track-navigated",
	LibraryRefreshed: "library-refreshed",
	ScanLimited: "scan-limited",
	ScanStarted: "scan-started",
	PlaybackPaused: "playback-paused",
	VolumeChanged: "volume-changed",
	SourceFocused: "source-focused",
	TimeModeChanged: "time-mode-changed",
	UndoRequested: "undo-requested",
	RevealInFinder: "reveal-in-finder",
	WorkspaceRestored: "workspace-restored",
	TrackHeard: "track-heard",
	PathCopied: "path-copied",
	TrackPreview: "track-preview",
	FavoriteAdded: "favorite-added",
	FavoriteRemoved: "favorite-removed",
	FavoritesChecked: "favorites-checked",
	LocaleChanged: "locale-changed",
	TargetFolderSelected: "target-folder-selected",
	TrackDropped: "track-dropped",
	WaveformReady: "waveform-ready",
	WaveformError: "waveform-error",
	WaveformSeek: "waveform-seek",
	AutoplayChanged: "autoplay-changed",
	WriteDenied: "write-denied",
} as const;
export type EventKind = (typeof EventKind)[keyof typeof EventKind];

export const TimeMode = { Current: "current", Remaining: "remaining" } as const;
export type TimeMode = (typeof TimeMode)[keyof typeof TimeMode];

export const DeferredStatus = { Open: "open", Resolved: "resolved" } as const;
export type DeferredStatus = (typeof DeferredStatus)[keyof typeof DeferredStatus];

export const Requirement = {
	R01: "R-01",
	R02: "R-02",
	R03: "R-03",
	R04: "R-04",
	R05: "R-05",
	R06: "R-06",
	R07: "R-07",
	R08: "R-08",
	R09: "R-09",
	R10: "R-10",
	R11: "R-11",
	R12: "R-12",
	R13: "R-13",
	R14: "R-14",
	R15: "R-15",
	R16: "R-16",
	R17: "R-17",
	R18: "R-18",
	R19: "R-19",
	R20: "R-20",
	R21: "R-21",
	R22: "R-22",
	R23: "R-23",
	R24: "R-24",
	R25: "R-25",
	R26: "R-26",
	R27: "R-27",
	R28: "R-28",
	R29: "R-29",
	R30: "R-30",
	R31: "R-31",
	R32: "R-32",
	R33: "R-33",
	R34: "R-34",
	R35: "R-35",
	R36: "R-36",
	R37: "R-37",
	R38: "R-38",
	R39: "R-39",
	R40: "R-40",
	R41: "R-41",
	R42: "R-42",
	R43: "R-43",
	R44: "R-44",
	R45: "R-45",
	R46: "R-46",
	R47: "R-47",
	R48: "R-48",
	R49: "R-49",
	R50: "R-50",
	R51: "R-51",
	R52: "R-52",
	R53: "R-53",
	R54: "R-54",
	R55: "R-55",
	R56: "R-56",
	R57: "R-57",
	R58: "R-58",
	R59: "R-59",
	R60: "R-60",
	R61: "R-61",
	R62: "R-62",
	R63: "R-63",
	R64: "R-64",
	R65: "R-65",
	R66: "R-66",
	R67: "R-67",
	R68: "R-68",
	R69: "R-69",
	R70: "R-70",
	R71: "R-71",
	R72: "R-72",
	R73: "R-73",
} as const;
export type Requirement = (typeof Requirement)[keyof typeof Requirement];

export const BinFolderName = "BIN";
export const SwipeThresholdPx = 90;
export const LongPressMs = 500;
export const EventLogLimit = 40;
export const WaveformHeight = 76;
/**
 * Chromium's decodeAudioData rejects ArrayBuffers >= 2 GiB ("size exceeds the
 * supported range"): measured 2000 MiB decoded, 2048 MiB rejected. wavesurfer
 * fetches the whole file and decodes it into Float32 PCM, so a tab needs ~4x
 * the file size in RAM at the peak.
 */
export const MaxDecodeBytes = 2 * 1024 * 1024 * 1024 - 1;
export const MaxWalkFiles = 2000;
export const MaxWalkDirs = 500;
export const MaxTreeRows = MaxWalkDirs;
export const VirtualRowHeightPx = 56;
export const VirtualOverscan = 6;
export const ContextMenuWidthPx = 220;
export const ContextMenuHeightPx = 190;

export function decisionForDirection(direction: SwipeDirection): Decision {
	return direction === SwipeDirection.Left ? Decision.Reject : Decision.Keep;
}
