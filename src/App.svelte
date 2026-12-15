<script lang="ts">
import { setContext } from "svelte";
import { onMount } from "svelte";
import DeferredPanel from "./lib/components/DeferredPanel.svelte";
import EventLogPanel from "./lib/components/EventLogPanel.svelte";
import FavoritesPanel from "./lib/components/FavoritesPanel.svelte";
import OrganizeDialog from "./lib/components/OrganizeDialog.svelte";
import OrganizeMenu from "./lib/components/OrganizeMenu.svelte";
import SourceList from "./lib/components/SourceList.svelte";
import SourcePickerDialog from "./lib/components/SourcePickerDialog.svelte";
import ScanProgressPanel from "./lib/components/ScanProgressPanel.svelte";
import TargetFolderPanel from "./lib/components/TargetFolderPanel.svelte";
import TargetChoiceDialog from "./lib/components/TargetChoiceDialog.svelte";
import TargetFolderPickerDialog from "./lib/components/TargetFolderPickerDialog.svelte";
import PlayerPanel from "./lib/components/PlayerPanel.svelte";
import TrackTable from "./lib/components/TrackTable.svelte";
import {
	decide,
	initialLibrary,
	lastDecision,
	markHeard,
	nextUndecided,
	statsFor,
	statusFor,
	undecidedFrom,
	undo as undoLibrary,
	withoutMoved,
} from "./lib/decisions";
import { DEFERRED, missingRequirements } from "./lib/deferred";
import {
	Locale,
	Decision,
	EventKind,
	FolderId,
	MaxDecodeBytes,
	MoveTargetKind,
	NavigationDirection,
	OrganizeMode,
	SwipeDirection,
	TimeMode,
	TrackStatus,
	decisionForDirection,
} from "./lib/enums";
import { appendEvent } from "./lib/events";
import { KeyboardAction, keyboardAction } from "./lib/keyboard";
import { DecisionLabel } from "./lib/labels";
import { isFormTarget, sourceIdOf, stepTrackId } from "./lib/navigation";
import { folderIn } from "./lib/organize";
import { createHttpProvider } from "./lib/provider";
import { EMPTY_SCAN_PROGRESS } from "./lib/scan-progress";
import { clampVolume, volumePercent } from "./lib/player-state";
import { tracksInFolder } from "./lib/tree";
import { fileNameFromPath, mediaUrlForPath } from "./lib/preview";
import { isFavorite, toggleFavorite } from "./lib/favorites";
import { I18N_CONTEXT, type I18nContext, type TranslationKey, translate } from "./lib/i18n";
import { resolveTargetChoice } from "./lib/target-folders";
import { loadWorkspaceState, saveWorkspaceState } from "./lib/workspace-state";
import type {
	AppEvent,
	FolderInfo,
	FolderNode,
	FolderTrack,
	LibrarySnapshot,
	LibraryState,
	MoveOrigin,
	MoveReceipt,
	MoveTarget,
	MutationResult,
	OrganizeDraft,
	RevealTarget,
	ScanProgress,
	SourceInfo,
	SourceNode,
	Track,
} from "./lib/types";

const provider = createHttpProvider();
const missingIds = missingRequirements();

let library: LibraryState = $state(initialLibrary([]));
let events: readonly AppEvent[] = $state([]);
let folders: readonly FolderNode[] = $state([]);
let sources: readonly SourceNode[] = $state([]);
let source: SourceInfo | null = $state(null);
let selectedIds: readonly string[] = $state([]);
let currentIndex: number | null = $state(null);
let isConnectOpen = $state(false);
let isSidebarOpen = $state(true);
let autoplay = $state(true);
let volume = $state(0.8);
let playing = $state(false);
let sourceList: { moveFocus(delta: number): void; activateFocused(): void } | null = $state(null);
let player: { togglePlay(): void; stopPlayback(): void } | null = $state(null);
let currentTime = $state(0);
let durationSec = $state(0);
let timeMode: TimeMode = $state(TimeMode.Current);
let activeFolderId: string = $state(FolderId.All);
let waveformError: string | null = $state(null);
let sourceError = $state("");
let menu: { x: number; y: number; count: number } | null = $state(null);
let revealTarget: RevealTarget | null = $state(null);
let menuFromSource = $state(false);
let chosenTargets: readonly string[] = $state([]);
let expandedSourceIds: readonly string[] = $state(["host"]);
let expandedTargets: readonly string[] = $state([]);
let folderInfos: Record<string, FolderInfo> = $state({});
let restoreSourcePath: string | null = $state(null);
let durations: Map<string, number | null> = $state(new Map());
let organizeMode: OrganizeMode | null = $state(null);
let isTargetPickerOpen = $state(false);
let targetFolderPath: string | null = $state(null);
let movedTrackIds: readonly string[] = $state([]);
let moveGroups: MoveReceipt[][] = $state([]);
let targetChoiceTrack: Track | null = $state(null);
let favorites: readonly string[] = $state([]);
let favoriteAvailability: Record<string, boolean> = $state({});
let menuFavoritePath: string | null = $state(null);
let locale: Locale = $state(Locale.De);
let pendingPlayId: string | null = $state(null);
let previewPath: string | null = $state(null);
let previewUrl: string | null = $state(null);
let previewTrack: Track | null = $state(null);
let isScanning = $state(false);
let scanProgress: ScanProgress = $state(EMPTY_SCAN_PROGRESS);

let currentTrack: Track | null = $derived(
	currentIndex === null ? null : (library.tracks[currentIndex] ?? null),
);
let stats = $derived(statsFor(library));
let filteredTracks = $derived(tracksInFolder(library.tracks, activeFolderId, folders));
let activeFolderLabel = $derived(folderIn(folders, activeFolderId)?.name ?? "Alle Dateien");
let organizeDialogMode: OrganizeMode = $derived(organizeMode ?? OrganizeMode.CreateFolder);
let isStarted = $derived(source !== null && library.tracks.length > 0);
let activeSourceId = $derived(sourceIdOf(source));
let displayTrack: Track | null = $derived(previewTrack ?? currentTrack);
let playingPreviewName = $derived(
	playing && previewPath !== null ? fileNameFromPath(previewPath) : null,
);
let waveformUrl: string | null = $derived(
	previewUrl ??
		(currentTrack === null || currentTrack.sizeBytes > MaxDecodeBytes
			? null
			: provider.mediaUrl(currentTrack)),
);

function stopPreview(): void {
	previewPath = null;
	previewUrl = null;
	previewTrack = null;
	player?.stopPlayback();
}

function clearPreview(): void {
	previewPath = null;
	previewUrl = null;
	previewTrack = null;
}

function previewTargetTrack(folderPath: string, item: FolderTrack): void {
	const full = `${folderPath}/${item.name}`;
	if (previewPath === full) {
		player?.togglePlay();
		return;
	}
	previewPath = full;
	previewUrl = mediaUrlForPath(folderPath, item.name);
	previewTrack = {
		id: `preview:${full}`,
		name: item.name,
		sizeBytes: 0,
		durationSec: null,
		folderId: folderPath,
		relPath: full,
	};
	durationSec = 0;
	currentTime = 0;
	waveformError = null;
	if (item.origin && statusFor(library, item.origin.trackId) === TrackStatus.Unheard) {
		library = markHeard(library, item.origin.trackId);
		emit(EventKind.TrackHeard, `${item.name} · im Zielordner gehört`);
	}
	emit(EventKind.TrackPreview, item.name);
}

async function discardTargetTrack(folderPath: string, name: string): Promise<void> {
	try {
		const result = await provider.discardFile(folderPath, name);
		if (previewPath === `${folderPath}/${name}`) stopPreview();
		applySnapshot(result.snapshot);
		void refreshFolderInfo([folderPath]);
		emit(EventKind.TracksMoved, `${name} → Papierkorb`);
	} catch (error) {
		emit(EventKind.WriteDenied, error instanceof Error ? error.message : String(error));
	}
}

function emit(kind: EventKind, detail: string): void {
	events = appendEvent(events, kind, detail, provider.id);
}

function statusForTrack(id: string): TrackStatus {
	return statusFor(library, id);
}

function applySnapshot(snapshot: LibrarySnapshot, removedIds: readonly string[] = []): void {
	const previousId = currentTrack?.id ?? null;
	movedTrackIds = [...new Set([...movedTrackIds, ...removedIds])];
	const visible = withoutMoved(snapshot.tracks, movedTrackIds);
	library = {
		tracks: visible,
		decisions: library.decisions,
		heard: library.heard,
		history: library.history,
	};
	folders = snapshot.folders;
	source = snapshot.source;
	if (previousId) {
		const index = visible.findIndex((track) => track.id === previousId);
		currentIndex = index >= 0 ? index : visible.length > 0 ? 0 : null;
	} else {
		currentIndex = visible.length > 0 ? 0 : null;
	}
}

/** A playing track must stop before its file is renamed away. */
function stopBeforeMove(ids: readonly string[]): void {
	const current = currentTrack;
	if (current && ids.includes(current.id)) {
		player?.stopPlayback();
		playing = false;
		emit(EventKind.PlaybackStopped, "vor Verschieben gestoppt");
	}
}

function selectTrack(index: number): void {
	clearPreview();
	const track = library.tracks[index];
	if (!track) return;
	currentIndex = index;
	waveformError =
		track.sizeBytes > MaxDecodeBytes
			? `Zu gross zum Decodieren (${Math.round(track.sizeBytes / 1_048_576)} MB) — serverseitige Peaks sind P2`
			: null;
	emit(EventKind.TrackSelected, track.name);
	if (autoplay) emit(EventKind.PlaybackStarted, provider.audioFor(track).url);
}

async function loadSources(): Promise<void> {
	try {
		sources = await provider.listSources();
		void checkFavorites();
		emit(
			EventKind.SourceConnected,
			`${sources.filter((node) => node.selectable).length} Quellen am Host gemountet`,
		);
	} catch (error) {
		sourceError = error instanceof Error ? error.message : String(error);
	}
}

async function chooseSource(selection: { id: string } | { path: string }): Promise<void> {
	isScanning = true;
	scanProgress = EMPTY_SCAN_PROGRESS;
	emit(EventKind.ScanStarted, "Hintergrund-Scan gestartet · GUI bleibt bedienbar");
	try {
		const snapshot = await provider.selectSource(selection, (progress) => {
			scanProgress = progress;
		});
		library = initialLibrary(snapshot.tracks);
		durations = new Map();
		movedTrackIds = [];
		moveGroups = [];
		targetFolderPath = null;
		folders = snapshot.folders;
		source = snapshot.source;
		currentIndex = snapshot.tracks.length > 0 ? 0 : null;
		activeFolderId = FolderId.All;
		selectedIds = [];
		waveformError = null;
		isConnectOpen = false;
		sourceError = "";
		emit(EventKind.SourceSelected, snapshot.source?.name ?? "unbekannt");
		emit(
			EventKind.LibraryRefreshed,
			`${snapshot.tracks.length} Audiodateien · ${snapshot.folders.length} Ordner`,
		);
		if (snapshot.truncated) {
			emit(EventKind.ScanLimited, "Auswahl zu gross — Scan begrenzt, bitte Unterordner wählen");
		}
		selectTrack(0);
		persistWorkspace();
	} catch (error) {
		sourceError = error instanceof Error ? error.message : String(error);
		emit(EventKind.WriteDenied, sourceError);
	} finally {
		isScanning = false;
	}
}

async function browseNode(node: SourceNode): Promise<readonly SourceNode[]> {
	try {
		const result = await provider.browse(node.path, "", node.id);
		emit(EventKind.FolderSelected, `${node.name} · ${result.total} Unterordner`);
		return result.nodes;
	} catch (error) {
		sourceError = error instanceof Error ? error.message : String(error);
		return [];
	}
}

async function searchNode(node: SourceNode, query: string): Promise<readonly SourceNode[]> {
	try {
		const result = await provider.browse(node.path, query, node.id);
		return result.nodes;
	} catch {
		return [];
	}
}

function togglePlayFor(track: Track): void {
	clearPreview();
	if (currentTrack?.id === track.id) {
		player?.togglePlay();
		return;
	}
	const index = library.tracks.findIndex((entry) => entry.id === track.id);
	if (index < 0) return;
	pendingPlayId = track.id;
	selectTrack(index);
}

function addTrackToTarget(track: Track): void {
	const choice = resolveTargetChoice(chosenTargets);
	if (choice.kind === "keep") {
		void swipeTrack(track, SwipeDirection.Right, false);
		return;
	}
	if (choice.kind === "auto") {
		void moveTracksTo([track.id], choice.path);
		return;
	}
	targetChoiceTrack = track;
}

function submitTargetChoice(folderPath: string): void {
	const track = targetChoiceTrack;
	targetChoiceTrack = null;
	if (track) void moveTracksTo([track.id], folderPath);
}

function onWaveformReady(duration: number): void {
	durationSec = duration;
	currentTime = 0;
	if (currentTrack && !previewPath) durations = new Map(durations).set(currentTrack.id, duration);
	if (pendingPlayId && currentTrack?.id === pendingPlayId && !autoplay) {
		pendingPlayId = null;
		player?.togglePlay();
	} else if (pendingPlayId) {
		pendingPlayId = null;
	}
	emit(EventKind.WaveformReady, `${duration.toFixed(1)} s dekodiert`);
}

/** Only the virtualised visible rows are resolved, on demand, with a server-side cache. */
function onRequestDurations(ids: readonly string[]): void {
	const missing = ids.filter((id) => !durations.has(id));
	if (missing.length === 0) return;
	void Promise.all(
		missing.map(async (id) => {
			try {
				const result = await provider.duration(id);
				durations = new Map(durations).set(id, result.durationSec);
			} catch {
				// keep unknown durations empty rather than inventing a value
			}
		}),
	);
}

function onTimeUpdate(timeSec: number): void {
	currentTime = timeSec;
}

function toggleTimeMode(): void {
	timeMode = timeMode === TimeMode.Current ? TimeMode.Remaining : TimeMode.Current;
	emit(EventKind.TimeModeChanged, timeMode);
}

function requestUndo(): void {
	emit(EventKind.UndoRequested, "Cmd/Ctrl + Z");
	void undoLast();
}

function onWaveformError(message: string): void {
	waveformError = message;
	emit(EventKind.WaveformError, message);
}

function onWaveformSeek(timeSec: number): void {
	emit(EventKind.WaveformSeek, `${timeSec.toFixed(1)} s · ab Position`);
}

function toggleAutoplay(): void {
	autoplay = !autoplay;
	emit(EventKind.AutoplayChanged, autoplay ? "an" : "aus");
}

function onVolumeChange(value: number): void {
	volume = clampVolume(value);
	emit(EventKind.VolumeChanged, `${volumePercent(volume)} %`);
}

function onPlayingChange(value: boolean): void {
	playing = value;
	if (value && currentTrack && !previewPath) {
		const before = statusFor(library, currentTrack.id);
		library = markHeard(library, currentTrack.id);
		if (before === TrackStatus.Unheard) {
			emit(EventKind.TrackHeard, `${currentTrack.name} · gehört`);
		}
	}
	if (!value) emit(EventKind.PlaybackPaused, "Pause / Stopp");
}

async function swipeTrack(
	track: Track,
	direction: SwipeDirection,
	advance: boolean,
): Promise<void> {
	const removedIndex = currentIndex ?? 0;
	const decision = decisionForDirection(direction);
	emit(
		direction === SwipeDirection.Left ? EventKind.SwipeLeft : EventKind.SwipeRight,
		`${track.name} · ${DecisionLabel[decision]}`,
	);
	stopBeforeMove([track.id]);
	try {
		let receipt: MoveReceipt | null = null;
		let result: MutationResult | null = null;
		if (decision === Decision.Reject) {
			result = await provider.trashTrack(track);
			receipt = result.receipts[0] ?? null;
			if (receipt) emit(EventKind.Trashed, receipt.to);
		}
		// Record against the pre-move library: the refreshed snapshot may not contain
		// the moved track id (e.g. when the walk is truncated), which used to drop Trash + undo.
		library = decide(library, track.id, decision, receipt);
		if (result) applySnapshot(result.snapshot, [track.id]);
		if (!advance) return;
		const next = result
			? undecidedFrom(library, removedIndex)
			: nextUndecided(library, removedIndex);
		if (next === null) {
			currentIndex = null;
			emit(EventKind.PlaybackStopped, "Alle Tracks bewertet");
		} else {
			selectTrack(next);
		}
	} catch (error) {
		emit(EventKind.WriteDenied, error instanceof Error ? error.message : String(error));
	}
}

async function swipe(direction: SwipeDirection): Promise<void> {
	if (!isStarted || currentIndex === null) return;
	const track = library.tracks[currentIndex];
	if (track) await swipeTrack(track, direction, true);
}

async function undoLast(): Promise<void> {
	const last = lastDecision(library);
	if (!last) {
		const group = moveGroups[moveGroups.length - 1];
		if (!group) return;
		try {
			let snapshot: LibrarySnapshot | null = null;
			for (const receipt of group) {
				const restored = await provider.restore(receipt);
				snapshot = restored.snapshot;
			}
			moveGroups = moveGroups.slice(0, -1);
			const restoredIds = group.map((receipt) => receipt.trackId);
			movedTrackIds = movedTrackIds.filter((id) => !restoredIds.includes(id));
			if (snapshot) applySnapshot(snapshot);
			void refreshFolderInfo();
			emit(EventKind.Undo, `${group.length} Tracks zurück`);
		} catch (error) {
			emit(EventKind.WriteDenied, error instanceof Error ? error.message : String(error));
		}
		return;
	}
	try {
		const restoredIds = last.receipt ? [last.receipt.trackId] : [];
		movedTrackIds = movedTrackIds.filter((id) => !restoredIds.includes(id));
		if (last.receipt) {
			const result = await provider.restore(last.receipt);
			applySnapshot(result.snapshot);
		}
		library = undoLibrary(library);
		emit(EventKind.Undo, `${last.trackId}${last.receipt ? " · aus dem Papierkorb zurück" : ""}`);
		const index = library.tracks.findIndex((track) => track.id === last.trackId);
		if (index >= 0) selectTrack(index);
	} catch (error) {
		emit(EventKind.WriteDenied, error instanceof Error ? error.message : String(error));
	}
}

function navigate(direction: NavigationDirection): void {
	if (!isStarted) return;
	const nextId = stepTrackId(filteredTracks, currentTrack?.id ?? null, direction);
	if (!nextId) return;
	const index = library.tracks.findIndex((track) => track.id === nextId);
	if (index < 0) return;
	selectTrack(index);
	emit(EventKind.TrackNavigated, `${nextId} · ${direction}`);
}

function onWindowKeyDown(event: KeyboardEvent): void {
	if (
		isConnectOpen ||
		menu !== null ||
		organizeMode !== null ||
		isTargetPickerOpen ||
		targetChoiceTrack !== null
	)
		return;
	const inForm = isFormTarget(event.target);
	const action = keyboardAction(event.key, event.shiftKey, inForm, event.metaKey || event.ctrlKey);
	if (action === KeyboardAction.None) return;
	event.preventDefault();
	switch (action) {
		case KeyboardAction.TrackUp:
			navigate(NavigationDirection.Up);
			break;
		case KeyboardAction.TrackDown:
			navigate(NavigationDirection.Down);
			break;
		case KeyboardAction.SourceUp:
			sourceList?.moveFocus(-1);
			emit(EventKind.SourceFocused, "Shift + ↑ · Datenquellen");
			break;
		case KeyboardAction.SourceDown:
			sourceList?.moveFocus(1);
			emit(EventKind.SourceFocused, "Shift + ↓ · Datenquellen");
			break;
		case KeyboardAction.ActivateSource:
			sourceList?.activateFocused();
			break;
		case KeyboardAction.DeleteTrack:
			void swipe(SwipeDirection.Left);
			break;
		case KeyboardAction.TogglePlay:
			player?.togglePlay();
			break;
		case KeyboardAction.Undo:
			requestUndo();
			break;
		default:
			break;
	}
}

function toggleSidebar(): void {
	isSidebarOpen = !isSidebarOpen;
	emit(EventKind.SidebarToggled, isSidebarOpen ? "sichtbar" : "ausgeblendet");
}

function triggerProvider(): void {
	emit(
		EventKind.ProviderPing,
		`Event + Provider · ${DEFERRED.length} offene Entscheidung(en) · ${missingIds.length} offene R-IDs`,
	);
}

function selectFromTable(track: Track): void {
	const index = library.tracks.findIndex((item) => item.id === track.id);
	if (index >= 0) selectTrack(index);
}

function toggleSelect(id: string): void {
	selectedIds = selectedIds.includes(id)
		? selectedIds.filter((item) => item !== id)
		: [...selectedIds, id];
	emit(EventKind.SelectionChanged, `${selectedIds.length} ausgewählt`);
}

function selectAllVisible(): void {
	const visibleIds = filteredTracks.map((track) => track.id);
	const allSelected = visibleIds.every((id) => selectedIds.includes(id));
	selectedIds = allSelected
		? selectedIds.filter((id) => !visibleIds.includes(id))
		: [...new Set([...selectedIds, ...visibleIds])];
	emit(EventKind.SelectionChanged, `${selectedIds.length} ausgewählt`);
}

function ensureSelection(track: Track): readonly string[] {
	return selectedIds.includes(track.id) ? selectedIds : [...selectedIds, track.id];
}

function openRowMenu(x: number, y: number, track: Track): void {
	const next = ensureSelection(track);
	selectedIds = next;
	revealTarget = { kind: "track", trackId: track.id };
	menuFromSource = false;
	menu = {
		x: Math.max(8, Math.min(x, window.innerWidth - 220)),
		y: Math.max(8, Math.min(y, window.innerHeight - 180)),
		count: next.length,
	};
	emit(EventKind.ContextMenuOpened, `⋯ · ${next.length} Tracks`);
}

function openSourceMenu(node: SourceNode, x: number, y: number): void {
	revealTarget = { kind: "folder", path: node.path };
	menuFavoritePath = node.selectable && node.path ? node.path : null;
	menuFromSource = true;
	menu = {
		x: Math.max(8, Math.min(x, window.innerWidth - 220)),
		y: Math.max(8, Math.min(y, window.innerHeight - 180)),
		count: selectedIds.length,
	};
	emit(EventKind.ContextMenuOpened, `Datenquelle · ${node.name}`);
}

async function revealInFinder(): Promise<void> {
	if (!revealTarget) return;
	const target = revealTarget;
	menu = null;
	try {
		const result = await provider.reveal(target);
		emit(EventKind.RevealInFinder, `${result.path} · ${result.kind}`);
	} catch (error) {
		emit(EventKind.WriteDenied, error instanceof Error ? error.message : String(error));
	}
}

function openContextMenu(event: MouseEvent, track: Track): void {
	event.preventDefault();
	openRowMenu(event.clientX, event.clientY, track);
}

function openLongPressMenu(x: number, y: number, track: Track): void {
	openRowMenu(x, y, track);
}

function openOrganizeFromHeader(): void {
	if (selectedIds.length === 0) return;
	const first = selectedIds[0];
	revealTarget = first ? { kind: "track", trackId: first } : null;
	menuFromSource = false;
	menu = { x: 420, y: 220, count: selectedIds.length };
	emit(EventKind.ContextMenuOpened, `Header · ${selectedIds.length} Tracks`);
}

async function refreshFolderInfo(paths: readonly string[] = chosenTargets): Promise<void> {
	await Promise.all(
		paths.map(async (folderPath) => {
			try {
				const info = await provider.folderInfo(folderPath);
				folderInfos = { ...folderInfos, [folderPath]: info };
			} catch {
				// an unmounted destination simply has no info
			}
		}),
	);
}

async function undoFromFolder(origin: MoveOrigin, folderPath: string): Promise<void> {
	if (previewPath === origin.toAbsolute) stopPreview();
	try {
		const result = await provider.restoreFile(origin);
		movedTrackIds = movedTrackIds.filter((id) => id !== origin.trackId);
		moveGroups = moveGroups
			.map((group) => group.filter((receipt) => receipt.trackId !== origin.trackId))
			.filter((group) => group.length > 0);
		applySnapshot(result.snapshot);
		void refreshFolderInfo([folderPath]);
		const name = origin.toAbsolute.split("/").filter(Boolean).pop() ?? "Track";
		emit(EventKind.Undo, `${name} · zurück an den Ursprung`);
	} catch (error) {
		emit(EventKind.WriteDenied, error instanceof Error ? error.message : String(error));
	}
}

function toggleTargetFolder(folderPath: string): void {
	expandedTargets = expandedTargets.includes(folderPath)
		? expandedTargets.filter((entry) => entry !== folderPath)
		: [...expandedTargets, folderPath];
	persistWorkspace();
	void refreshFolderInfo([folderPath]);
}

function selectTargetFolder(folderPath: string): void {
	targetFolderPath = folderPath;
	emit(EventKind.TargetFolderSelected, folderPath);
	persistWorkspace();
}

function addTargetFolder(absolute: string): void {
	chosenTargets = [...new Set([...chosenTargets, absolute])];
	targetFolderPath = absolute;
	isTargetPickerOpen = false;
	emit(EventKind.TargetFolderSelected, absolute);
	persistWorkspace();
	void refreshFolderInfo([absolute]);
}

function removeTargetFolder(folderPath: string): void {
	chosenTargets = chosenTargets.filter((entry) => entry !== folderPath);
	const remaining = { ...folderInfos };
	delete remaining[folderPath];
	folderInfos = remaining;
	if (targetFolderPath === folderPath) targetFolderPath = chosenTargets[0] ?? null;
	persistWorkspace();
}

/** Chosen destinations are absolute paths, independent of the active source. */
function currentMoveTarget(): MoveTarget {
	return targetFolderPath
		? { kind: MoveTargetKind.AbsoluteFolder, path: targetFolderPath }
		: { kind: MoveTargetKind.ExistingFolder, folderId: FolderId.All };
}

async function moveTracksTo(
	ids: readonly string[],
	folderIdOrTarget?: string | MoveTarget,
): Promise<void> {
	if (ids.length === 0) return;
	const target: MoveTarget =
		typeof folderIdOrTarget === "string"
			? { kind: MoveTargetKind.AbsoluteFolder, path: folderIdOrTarget }
			: (folderIdOrTarget ?? currentMoveTarget());
	stopBeforeMove(ids);
	try {
		const draft: OrganizeDraft = { mode: OrganizeMode.MoveToExisting, target };
		const result = await provider.organize(draft, [...ids]);
		if (result.receipts.length > 0) moveGroups = [...moveGroups, [...result.receipts]];
		applySnapshot(result.snapshot, ids);
		const label =
			target.kind === MoveTargetKind.AbsoluteFolder
				? target.path
				: target.kind === MoveTargetKind.ExistingFolder
					? target.folderId
					: "Ziel";
		emit(EventKind.TracksMoved, `${ids.length} Tracks → ${label}`);
		if (target.kind === MoveTargetKind.AbsoluteFolder) void refreshFolderInfo([target.path]);
		selectedIds = [];
		emit(EventKind.SelectionChanged, "Auswahl geleert");
	} catch (error) {
		emit(EventKind.WriteDenied, error instanceof Error ? error.message : String(error));
	}
}

function onDropTrack(trackId: string, folderPath: string): void {
	emit(EventKind.TrackDropped, `${trackId} → ${folderPath}`);
	void moveTracksTo([trackId], folderPath);
}

function openTargetPicker(): void {
	isTargetPickerOpen = true;
}

async function createSubfolder(parentPath: string, name: string): Promise<void> {
	try {
		const result = await provider.createFolder(FolderId.All, name, parentPath);
		applySnapshot(result.snapshot);
		if (result.folder) addTargetFolder(result.folder.path);
		emit(EventKind.FolderCreated, `${name} · ${result.folder?.path ?? name}`);
	} catch (error) {
		emit(EventKind.WriteDenied, error instanceof Error ? error.message : String(error));
	}
}

function openTargetFolderMenu(folderPath: string, x: number, y: number): void {
	revealTarget = { kind: "folder", path: folderPath };
	menuFromSource = true;
	menu = {
		x: Math.max(8, Math.min(x, window.innerWidth - 220)),
		y: Math.max(8, Math.min(y, window.innerHeight - 180)),
		count: selectedIds.length,
	};
	emit(EventKind.ContextMenuOpened, `Zielordner · ${folderPath.split("/").pop()}`);
}

function chooseOrganize(mode: OrganizeMode): void {
	organizeMode = mode;
	menu = null;
}

async function submitOrganize(draft: OrganizeDraft): Promise<void> {
	const ids = [...selectedIds];
	if (ids.length === 0) return;
	stopBeforeMove(ids);
	try {
		const draftTarget = draft.target;
		let target: MoveTarget = draftTarget;
		if (
			draft.mode === OrganizeMode.MoveToExisting &&
			draftTarget.kind === MoveTargetKind.ExistingFolder &&
			draftTarget.folderId.startsWith("/")
		) {
			target = { kind: MoveTargetKind.AbsoluteFolder, path: draftTarget.folderId };
		} else if (
			draftTarget.kind === MoveTargetKind.CreateFolder &&
			draftTarget.parentFolderId.startsWith("/")
		) {
			target = {
				kind: MoveTargetKind.CreateFolder,
				parentFolderId: FolderId.All,
				name: draftTarget.name,
				parentPath: draftTarget.parentFolderId,
			};
		}
		const result = await provider.organize({ mode: draft.mode, target }, ids);
		if (result.receipts.length > 0) moveGroups = [...moveGroups, [...result.receipts]];
		applySnapshot(result.snapshot, ids);
		if (draft.mode === OrganizeMode.CreateFolder && result.folder) {
			emit(EventKind.FolderCreated, `${result.folder.name} · ${result.folder.path}`);
			addTargetFolder(result.folder.path);
		}
		emit(EventKind.TracksMoved, `${ids.length} Tracks → ${result.folder?.path ?? "Ziel"}`);
		selectedIds = [];
		organizeMode = null;
		emit(EventKind.SelectionChanged, "Auswahl geleert");
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		emit(EventKind.WriteDenied, message);
		sourceError = message;
	}
}

async function checkFavorites(): Promise<void> {
	if (favorites.length === 0) {
		favoriteAvailability = {};
		return;
	}
	try {
		const result = await provider.favoriteStatus(favorites);
		favoriteAvailability = result.statuses;
		emit(EventKind.FavoritesChecked, `${favorites.length} Favoriten geprüft`);
	} catch (error) {
		sourceError = error instanceof Error ? error.message : String(error);
	}
}

function toggleFavoritePath(folderPath: string): void {
	const removed = isFavorite(favorites, folderPath);
	favorites = toggleFavorite(favorites, folderPath);
	persistWorkspace();
	emit(removed ? EventKind.FavoriteRemoved : EventKind.FavoriteAdded, folderPath);
	void checkFavorites();
}

function selectFavorite(folderPath: string): void {
	if (favoriteAvailability[folderPath] === false) return;
	void chooseSource({ path: folderPath });
}

const t = (key: TranslationKey): string => translate(locale, key);
setContext<I18nContext>(I18N_CONTEXT, {
	t,
	get locale() {
		return locale;
	},
});

function toggleLocale(): void {
	locale = locale === Locale.De ? Locale.En : Locale.De;
	persistWorkspace();
	emit(EventKind.LocaleChanged, locale);
}

function persistWorkspace(): void {
	const state = {
		sourcePath: source?.path ?? null,
		targetPath: targetFolderPath,
		targets: chosenTargets,
		expandedSources: expandedSourceIds,
		expandedTargets,
		favorites,
		locale,
	};
	saveWorkspaceState(state);
	void provider.saveWorkspace(state).catch(() => undefined);
}

async function copySourcePath(): Promise<void> {
	const value = source?.path ?? activeFolderLabel;
	if (!value) return;
	try {
		await navigator.clipboard.writeText(value);
		emit(EventKind.PathCopied, value);
	} catch {
		document.execCommand("copy");
		emit(EventKind.PathCopied, `${value} · markiert (Cmd/Ctrl + C)`);
	}
}

function onExpandedSourcesChange(ids: readonly string[]): void {
	expandedSourceIds = ids;
	persistWorkspace();
}

async function restoreWorkspace(): Promise<void> {
	// Host-side JSON is the source of truth: it survives reinstalls and is shared
	// by every browser/iPad. localStorage is only the offline fallback.
	let saved = loadWorkspaceState();
	try {
		const remote = await provider.loadWorkspace();
		if (remote.state) saved = remote.state;
	} catch {
		// older host or offline — keep the local state
	}
	if (saved.sourcePath) await chooseSource({ path: saved.sourcePath });
	chosenTargets = saved.targets;
	expandedTargets = saved.expandedTargets;
	expandedSourceIds = [...new Set(["host", ...saved.expandedSources])];
	restoreSourcePath = saved.sourcePath;
	targetFolderPath = saved.targetPath ?? saved.targets[0] ?? null;
	favorites = saved.favorites;
	locale = saved.locale;
	void refreshFolderInfo();
	void checkFavorites();
	if (saved.targets.length > 0 || saved.sourcePath) {
		emit(EventKind.WorkspaceRestored, `${saved.sourcePath ?? "—"} · ${saved.targets.length} Ziele`);
		persistWorkspace();
	}
}

onMount(() => void loadSources().then(restoreWorkspace));
</script>

<div class="app" data-testid="app-root">
	<header class="app-header">
		<div class="brand">traxer<span>.</span></div>
		<div class="stats" aria-label="Statistik">
			<span class="stat">{t("tracks")} <b>{stats.total}</b></span>
			<span class="stat">{t("heard")} <b>{stats.heard}</b></span>
			<span class="stat stat--good">{t("positive")} <b>{stats.positive}</b></span>
			<span class="stat stat--bad">{t("bin")} <b>{stats.negative}</b></span>
			<span class="stat">{t("selected")} <b>{selectedIds.length}</b></span>
			<span class="stat">{source?.name ?? t("noSource")}</span>
		</div>
		<div class="header-actions">
			<button
				type="button"
				class="btn btn--primary"
				data-testid="connect-btn"
				title={missingIds.join(" · ") || t("tooltipChooseSource")}
				onclick={() => (isConnectOpen = true)}>{t("chooseSource")}</button
			>
			<button
				type="button"
				class="btn btn--ghost btn--tiny"
				data-testid="locale-toggle"
				title={t("languageToggle")}
				onclick={toggleLocale}>{locale === Locale.De ? "DE" : "EN"} ⇄</button
			>
			<button
				type="button"
				class="btn btn--ghost"
				data-testid="organize-btn"
				disabled={selectedIds.length === 0}
				title={t("tooltipOrganize")}
				onclick={openOrganizeFromHeader}>{t("organize")}</button
			>
			<button
				type="button"
				class="btn btn--ghost"
				data-testid="undo-btn"
				disabled={library.history.length === 0}
				title={t("tooltipUndo")}
				onclick={undoLast}>{t("undo")}</button
			>
		</div>
	</header>

	{#if isScanning}
		<ScanProgressPanel progress={scanProgress} />
	{/if}

	<div class="workspace" class:no-sidebar={!isSidebarOpen}>
		{#if !isSidebarOpen}
			<button
				type="button"
				class="sidebar-reopen"
				data-testid="sidebar-reopen"
				aria-label={t("tooltipReopenSidebar")}
				title={t("tooltipReopenSidebar")}
				onclick={toggleSidebar}>☰</button
			>
		{/if}
		{#if isSidebarOpen}
			<aside class="sidebar panel" aria-label="Datenquellen und Ordner" data-testid="sidebar">
				<SourceList
					bind:this={sourceList}
					sidebarOpen={isSidebarOpen}
					onToggleSidebar={toggleSidebar}
					{sources}
					{activeSourceId}
					onBrowse={browseNode}
					onSearch={searchNode}
					onSelect={chooseSource}
					onSourceMenu={openSourceMenu}
			initialExpanded={expandedSourceIds}
			restorePath={restoreSourcePath}
			onExpandedChange={onExpandedSourcesChange}
				{favorites}
				onToggleFavorite={(node) => toggleFavoritePath(node.path)}
				onError={(message) => (sourceError = message)}
			/>
			<FavoritesPanel
				{favorites}
				availability={favoriteAvailability}
				onSelect={selectFavorite}
				onRemove={(folderPath) => toggleFavoritePath(folderPath)}
				onRefresh={() => void checkFavorites()}
			/>
			</aside>
		{/if}

		<main class="content">
			<div class="content-main">
				<div class="content-top">
				<div class="content-list">
				<TrackTable
					tracks={filteredTracks}
					sourcePath={source?.path ?? activeFolderLabel}
				onCopyPath={copySourcePath}
					currentId={currentTrack?.id ?? null}
					{selectedIds}
					{statusForTrack}
					onSelect={selectFromTable}
					onToggleSelect={toggleSelect}
					onSelectAll={selectAllVisible}
					onContextMenu={openContextMenu}
					onLongPress={openLongPressMenu}
					playingTrackId={playing && !previewPath ? (currentTrack?.id ?? null) : null}
					onTogglePlay={togglePlayFor}
					onAdd={addTrackToTarget}
					onSwipeTrack={(track, direction) => void swipeTrack(track, direction, false)}
					onRowMenu={openRowMenu}
					{durations}
					onRequestDurations={onRequestDurations}
					missingText={missingIds.join(" · ")}
				/>
				</div>
				<TargetFolderPanel
					targets={chosenTargets}
					activePath={targetFolderPath}
					{folderInfos}
					{expandedTargets}
					onToggleExpand={toggleTargetFolder}
					onUndoTrack={undoFromFolder}
					onPreview={previewTargetTrack}
					onDiscard={discardTargetTrack}
					{playingPreviewName}
					selectedCount={selectedIds.length}
					canMove={selectedIds.length > 0 && targetFolderPath !== null}
					onSelect={selectTargetFolder}
					onDrop={onDropTrack}
					onMoveSelected={() => void moveTracksTo([...selectedIds])}
					onAdd={openTargetPicker}
					onRemove={removeTargetFolder}
					onContextMenu={openTargetFolderMenu}
				/>
				</div>
			</div>
			<div class="content-dock">
				<PlayerPanel
					bind:this={player}
					track={displayTrack}
					status={displayTrack && !previewTrack
						? statusFor(library, displayTrack.id)
						: TrackStatus.Unheard}
					enabled={isStarted && displayTrack !== null}
					{waveformUrl}
					{autoplay}
					{volume}
					{playing}
					currentTime={currentTime}
					durationSec={durationSec}
					timeMode={timeMode}
					undoEnabled={library.history.length > 0 || moveGroups.length > 0}
					onTimeUpdate={onTimeUpdate}
					onToggleTime={toggleTimeMode}
					onUndo={requestUndo}
					waveformError={waveformError ??
						(displayTrack && displayTrack.sizeBytes > MaxDecodeBytes
							? `Zu gross zum Decodieren (${Math.round(displayTrack.sizeBytes / 1_048_576)} MB) — serverseitige Peaks sind P2`
							: null)}
					onSwipe={swipe}
					onWaveformReady={onWaveformReady}
					onWaveformError={onWaveformError}
					onWaveformSeek={onWaveformSeek}
					onToggleAutoplay={toggleAutoplay}
					onVolumeChange={onVolumeChange}
					onPlayingChange={onPlayingChange}
				/>
			</div>
			<details class="content-meta" data-testid="meta-details">
				<summary class="meta-summary">Ereignisse &amp; Entscheidungen</summary>
				<div class="meta-panels">
					<EventLogPanel {events} onTrigger={triggerProvider} />
					<DeferredPanel items={DEFERRED} providerId={provider.id} />
				</div>
			</details>
		</main>
	</div>

	{#if menu !== null}
		<OrganizeMenu
			x={menu.x}
			y={menu.y}
			count={menu.count}
			showOrganize={!menuFromSource}
			targetLabel={targetFolderPath}
			favoritePath={menuFromSource ? menuFavoritePath : null}
			favoriteActive={menuFavoritePath ? isFavorite(favorites, menuFavoritePath) : false}
			onToggleFavorite={() => menuFavoritePath && toggleFavoritePath(menuFavoritePath)}
			onChoose={chooseOrganize}
			onMoveToTarget={() => void moveTracksTo([...selectedIds])}
			onReveal={revealInFinder}
			onClose={() => (menu = null)}
		/>
	{/if}

	<SourcePickerDialog
		open={isConnectOpen}
		{sources}
		{activeSourceId}
		missingText={missingIds.join(" · ")}
		errorText={sourceError}
		onBrowse={browseNode}
		onSearch={searchNode}
		onSelect={chooseSource}
		onCancel={() => (isConnectOpen = false)}
		onError={(message) => (sourceError = message)}
	/>

	{#if isTargetPickerOpen}
		<TargetFolderPickerDialog
			{sources}
			activePath={targetFolderPath}
			onBrowse={browseNode}
			onSearch={searchNode}
			onError={(message) => (sourceError = message)}
			onPick={addTargetFolder}
			onCreate={createSubfolder}
			onCancel={() => (isTargetPickerOpen = false)}
		/>
	{/if}

	{#if targetChoiceTrack !== null}
		<TargetChoiceDialog
			targets={chosenTargets}
			trackName={targetChoiceTrack.name}
			onPick={submitTargetChoice}
			onCancel={() => (targetChoiceTrack = null)}
		/>
	{/if}

	{#if organizeMode !== null}
		<OrganizeDialog
			mode={organizeDialogMode}
			targets={chosenTargets}
			selectedCount={selectedIds.length}
			initialTargetFolderId={targetFolderPath ?? FolderId.All}
			missingText={missingIds.join(" · ")}
			onSubmit={submitOrganize}
			onCancel={() => (organizeMode = null)}
		/>
	{/if}
</div>

<svelte:window onkeydown={onWindowKeyDown} />