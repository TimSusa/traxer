<script lang="ts">
import { getContext } from "svelte";
import { I18N_CONTEXT, type I18nContext } from "../i18n";
import {
	BinFolderName,
	LongPressMs,
	Requirement,
	SwipeDirection,
	SwipeThresholdPx,
	TrackStatus,
	VirtualOverscan,
	VirtualRowHeightPx,
} from "../enums";
import { resizeColumn } from "../columns";
import { StatusLabel } from "../labels";
import { formatDuration } from "../track";
import type { Track } from "../types";
import { virtualWindow } from "../virtual-window";

interface Press {
	readonly x: number;
	readonly y: number;
	readonly at: number;
	readonly id: string;
}

let {
	tracks,
	sourcePath,
	onCopyPath,
	currentId,
	selectedIds,
	statusForTrack,
	playingTrackId,
	onSelect,
	onTogglePlay,
	onAdd,
	onToggleSelect,
	onSelectAll,
	onContextMenu,
	onLongPress,
	onSwipeTrack,
	onRowMenu,
	durations,
	onRequestDurations,
	missingText,
}: {
	tracks: readonly Track[];
	sourcePath: string;
	onCopyPath: () => void;
	currentId: string | null;
	selectedIds: readonly string[];
	statusForTrack: (id: string) => TrackStatus;
	playingTrackId: string | null;
	onSelect: (track: Track) => void;
	onTogglePlay: (track: Track) => void;
	onAdd: (track: Track) => void;
	onToggleSelect: (id: string) => void;
	onSelectAll: () => void;
	onContextMenu: (event: MouseEvent, track: Track) => void;
	onLongPress: (x: number, y: number, track: Track) => void;
	onSwipeTrack: (track: Track, direction: SwipeDirection) => void;
	onRowMenu: (x: number, y: number, track: Track) => void;
	durations: ReadonlyMap<string, number | null>;
	onRequestDurations: (ids: readonly string[]) => void;
	missingText: string;
} = $props();

const t = getContext<I18nContext>(I18N_CONTEXT).t;

let pathInput: HTMLInputElement | null = $state(null);
let press: Press | null = $state(null);
let dragX = $state(0);
let lastLongPressAt = 0;
const COLUMN_KEYS = ["select", "track", "duration", "status", "actions"] as const;
const COLUMNS = [
	{ key: "track", label: "Track" },
	{ key: "duration", label: "Dauer" },
	{ key: "status", label: "Status" },
	{ key: "actions", label: "Aktionen" },
] as const;
let columnWidths: Record<string, number> = $state({
	select: 44,
	track: 320,
	duration: 90,
	status: 120,
	actions: 150,
});
let resizing: { key: string; startX: number } | null = null;
let scroller: HTMLDivElement;
let scrollTop = $state(0);
let viewportHeight = $state(400);

let view = $derived(
	virtualWindow(tracks.length, scrollTop, viewportHeight, VirtualRowHeightPx, VirtualOverscan),
);
let slice = $derived(tracks.slice(view.start, view.end));
function startResize(event: PointerEvent, key: string): void {
	event.preventDefault();
	event.stopPropagation();
	resizing = { key, startX: event.clientX };
}

function onDragStartTrack(event: DragEvent, track: Track): void {
	event.dataTransfer?.setData("text/plain", track.id);
	if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
}

let allSelected = $derived(
	tracks.length > 0 && tracks.every((track) => selectedIds.includes(track.id)),
);

$effect(() => {
	onRequestDurations(slice.map((track) => track.id));
});

$effect(() => {
	const index = tracks.findIndex((track) => track.id === currentId);
	if (index < 0 || !scroller) return;
	const top = scroller.scrollTop;
	const rowTop = index * VirtualRowHeightPx;
	if (rowTop < top || rowTop + VirtualRowHeightPx > top + scroller.clientHeight) {
		scroller.scrollTop = Math.max(0, rowTop - scroller.clientHeight / 2);
		scrollTop = scroller.scrollTop;
	}
});

function onScroll(event: Event): void {
	if (event.currentTarget instanceof HTMLElement) scrollTop = event.currentTarget.scrollTop;
}

function inTable(event: Event): boolean {
	return (
		event.target instanceof HTMLElement && event.target.closest("[data-testid=table-wrap]") !== null
	);
}

function trackFor(event: Event): Track | null {
	if (!(event.target instanceof HTMLElement)) return null;
	const id = event.target.closest("tr[data-track-id]")?.getAttribute("data-track-id");
	return tracks.find((track) => track.id === id) ?? null;
}

function onWindowContextMenu(event: MouseEvent): void {
	if (!inTable(event)) return;
	const track = trackFor(event);
	if (!track) return;
	event.preventDefault();
	press = null;
	onContextMenu(event, track);
}

function onWindowDown(event: PointerEvent): void {
	if (!inTable(event)) return;
	if (event.target instanceof HTMLElement && event.target.closest("input, button")) return;
	const track = trackFor(event);
	if (!track) return;
	press = { x: event.clientX, y: event.clientY, at: performance.now(), id: track.id };
}

function onWindowMove(event: PointerEvent): void {
	if (resizing) {
		columnWidths = resizeColumn(columnWidths, resizing.key, event.clientX - resizing.startX);
		return;
	}
	if (press) dragX = event.clientX - press.x;
}

function onWindowUp(event: PointerEvent): void {
	if (resizing) {
		resizing = null;
		return;
	}
	if (!inTable(event) || !press) {
		press = null;
		dragX = 0;
		return;
	}
	const track = trackFor(event);
	if (!track || press.id !== track.id) {
		press = null;
		dragX = 0;
		return;
	}
	const dx = event.clientX - press.x;
	const dy = event.clientY - press.y;
	const held = performance.now() - press.at;
	const moved = Math.hypot(dx, dy);
	press = null;
	dragX = 0;
	// Horizontal swipe on a list item (works with touch on the iPad too).
	if (Math.abs(dx) >= SwipeThresholdPx && Math.abs(dx) > Math.abs(dy) * 1.5) {
		onSwipeTrack(track, dx < 0 ? SwipeDirection.Left : SwipeDirection.Right);
		return;
	}
	if (held >= LongPressMs && moved < 12) {
		lastLongPressAt = performance.now();
		onLongPress(event.clientX, event.clientY, track);
	}
}

function onWindowClick(event: MouseEvent): void {
	if (performance.now() - lastLongPressAt < 700) return;
	if (!inTable(event)) return;
	if (event.target instanceof HTMLElement && event.target.closest("input, button")) return;
	const track = trackFor(event);
	if (!track) return;
	onSelect(track);
}
</script>

<section class="panel">
	<div class="panel__head track-head">
		<h2 class="panel__title">Übersicht</h2>
	<div class="path-copy" data-testid="source-path" data-path={sourcePath}>
		<input
			class="path-copy__input"
			readonly
			value={sourcePath}
			title={sourcePath}
			aria-label="Ausgewählter Pfad (kopierbar)"
			data-testid="source-path-input"
			bind:this={pathInput}
		/>
		<button
			type="button"
			class="path-copy__btn"
			title={t("tooltipCopyPath")}
			aria-label="Ausgewählten Pfad kopieren"
			data-testid="source-path-copy"
			onclick={() => {
				pathInput?.select();
				onCopyPath();
			}}>⧉</button
		>
	</div>
		<span class="folder-count">{tracks.length} Tracks · {selectedIds.length} gewählt</span>
	</div>
	<div
		class="table-wrap is-expert"
		bind:this={scroller}
		bind:clientHeight={viewportHeight}
		onscroll={onScroll}
		data-testid="table-wrap"
	>
		<table class="table" data-testid="track-table">
			<colgroup>
				{#each COLUMN_KEYS as key (key)}
					<col style:width={`${columnWidths[key]}px`} />
				{/each}
			</colgroup>
			<thead>
				<tr>
					<th style:width={`${columnWidths.select}px`}>
						<input
							type="checkbox"
							class="row-check"
							checked={allSelected}
							aria-label="Alle sichtbaren Tracks auswählen"
							data-testid="select-all"
							onchange={onSelectAll}
						/>
					</th>
					{#each COLUMNS as column (column.key)}
						<th style:width={`${columnWidths[column.key]}px`}>
							<div class="th-inner">
								<span>{column.label}</span>
								<button
									type="button"
									class="col-resizer"
									aria-label={`${column.label}-Spaltenbreite ändern`}
									data-testid={`col-resize-${column.key}`}
								title={t("tooltipResizeColumn")}
									onpointerdown={(event) => startResize(event, column.key)}
								></button>
							</div>
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#if view.padTop > 0}
					<tr class="virtual-spacer" aria-hidden="true"
						><td colspan="5" style:height={`${view.padTop}px`}></td></tr
					>
				{/if}
				{#each slice as track (track.id)}
					<tr
						draggable="true"
						ondragstart={(event) => onDragStartTrack(event, track)}
						style:transform={press?.id === track.id && dragX !== 0
							? `translateX(${dragX}px)`
							: undefined}
						class:is-swiping={press?.id === track.id && dragX !== 0}
						data-status={statusForTrack(track.id)}
						data-track-id={track.id}
						data-testid={`row-${track.id}`}
						class:is-current={currentId === track.id}
						class:is-selected={selectedIds.includes(track.id)}
					>
						<td>
							<input
								type="checkbox"
								class="row-check"
								checked={selectedIds.includes(track.id)}
								aria-label={`${track.name} auswählen`}
								data-testid={`select-${track.id}`}
								onchange={() => onToggleSelect(track.id)}
							/>
						</td>
						<td class="cell-name" title={track.relPath}>{track.name}</td>
						<td class="cell-muted" data-testid={`duration-${track.id}`}>
							{formatDuration(durations.get(track.id) ?? track.durationSec)}
						</td>
						<td>
							<span class="status-badge" data-status={statusForTrack(track.id)} title={missingText}>
								{StatusLabel[statusForTrack(track.id)]}
							</span>
							{#if statusForTrack(track.id) === TrackStatus.HeardNegative}
								<span
									class="badge-bin"
									title={`${Requirement.R08}: echtes Verschieben erst in P1`}
								>
									{BinFolderName}
								</span>
							{/if}
						</td>
						<td>
							<div class="row-actions">
								<button
									type="button"
									class="row-icon-btn"
									class:is-playing={playingTrackId === track.id}
									title={playingTrackId === track.id ? "Pause" : "Abspielen"}
									aria-label={playingTrackId === track.id
										? `${track.name} pausieren`
										: `${track.name} abspielen`}
									data-testid={`row-play-${track.id}`}
									onclick={() => onTogglePlay(track)}>{playingTrackId === track.id
										? "⏸"
										: "▶"}</button
								>
								<button
									type="button"
									class="row-icon-btn row-icon-btn--remove"
									title={t("tooltipRemove")}
									aria-label="Remove"
									data-testid={`row-remove-${track.id}`}
									onclick={() => onSwipeTrack(track, SwipeDirection.Left)}>−</button
								>
								<button
									type="button"
									class="row-icon-btn row-icon-btn--add"
									title={t("tooltipAdd")}
									aria-label="Add"
									data-testid={`row-add-${track.id}`}
									onclick={() => onAdd(track)}>+</button
								>
								<button
									type="button"
									class="row-icon-btn"
									title={t("tooltipMenu")}
									aria-label="Kontextmenü öffnen"
									data-testid={`row-menu-${track.id}`}
									onclick={(event) => {
										const rect = event.currentTarget.getBoundingClientRect();
										onRowMenu(rect.left, rect.bottom, track);
									}}>⋯</button
								>
							</div>
						</td>
					</tr>
				{:else}
					<tr><td colspan="5" class="empty">Keine Tracks in diesem Ordner.</td></tr>
				{/each}
				{#if view.padBottom > 0}
					<tr class="virtual-spacer" aria-hidden="true"
						><td colspan="5" style:height={`${view.padBottom}px`}></td></tr
					>
				{/if}
			</tbody>
		</table>
	</div>
	<p class="hint" data-testid="virtual-info">
		Alle {tracks.length} Tracks geladen · {slice.length} Zeilen im DOM (virtualisiert).
	</p>
	<p class="hint mode-hint">
		↑ / ↓ bewegen den Cursor, Klick wählt, in der Zeile wischen: links = Remove, rechts = Add.
		Rechtsklick / langer Touch / ⋯ öffnet das Kontextmenü.
	</p>
</section>

<svelte:window
	oncontextmenu={onWindowContextMenu}
	onpointerdown={onWindowDown}
	onpointermove={onWindowMove}
	onpointerup={onWindowUp}
	onpointercancel={onWindowUp}
	onclick={onWindowClick}
/>