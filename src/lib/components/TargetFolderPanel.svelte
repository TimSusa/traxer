<script lang="ts">
import { getContext } from "svelte";
import { I18N_CONTEXT, type I18nContext } from "../i18n";
import type { FolderInfo, FolderTrack, MoveOrigin } from "../types";
import DisclosureIcon from "./DisclosureIcon.svelte";

let {
	targets,
	activePath,
	selectedCount,
	canMove,
	folderInfos,
	expandedTargets,
	onSelect,
	onDrop,
	onMoveSelected,
	onAdd,
	onRemove,
	onContextMenu,
	onToggleExpand,
	onUndoTrack,
	onPreview,
	onDiscard,
	playingPreviewName,
}: {
	targets: readonly string[];
	activePath: string | null;
	selectedCount: number;
	canMove: boolean;
	folderInfos: Record<string, FolderInfo>;
	expandedTargets: readonly string[];
	onSelect: (path: string) => void;
	onDrop: (trackId: string, path: string) => void;
	onMoveSelected: () => void;
	onAdd: () => void;
	onRemove: (path: string) => void;
	onContextMenu: (path: string, x: number, y: number) => void;
	onToggleExpand: (path: string) => void;
	onUndoTrack: (origin: MoveOrigin, folderPath: string) => void;
	onPreview: (folderPath: string, item: FolderTrack) => void;
	onDiscard: (folderPath: string, name: string) => void;
	playingPreviewName: string | null;
} = $props();

const t = getContext<I18nContext>(I18N_CONTEXT).t;

function basename(folderPath: string): string {
	return folderPath.split("/").filter(Boolean).pop() ?? folderPath;
}

function onDragOver(event: DragEvent): void {
	event.preventDefault();
	if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
}

function onDropOn(event: DragEvent, folderPath: string): void {
	event.preventDefault();
	const trackId = event.dataTransfer?.getData("text/plain");
	if (trackId) onDrop(trackId, folderPath);
}
</script>

<section class="panel target-panel" data-testid="target-panel" aria-label="Zielordner">
	<div class="panel__head">
		<h2 class="panel__title">Zielordner</h2>
		<div class="target-head-actions">
			{#if selectedCount > 0}
				<button
					type="button"
					class="target-move-selected"
					disabled={!canMove}
					title={t("tooltipMoveSelected")}
					data-testid="target-move-selected"
					onclick={onMoveSelected}>↳ {selectedCount} hierher</button
				>
			{/if}
			<button
				type="button"
				class="target-add"
				title={t("tooltipAddTarget")}
				aria-label="Zielordner auswählen"
				data-testid="target-add"
				onclick={onAdd}>+</button
			>
			<span class="folder-count">{targets.length}</span>
		</div>
	</div>
	<div class="target-list">
		{#each targets as target (target)}
			<div
				class="target-block"
				role="group"
				aria-label={`Ziel für Drag & Drop: ${basename(target)}`}
				data-drop-folder={target}
				ondragover={onDragOver}
				ondrop={(event) => onDropOn(event, target)}
			>
				<div
					class="target-row"
					oncontextmenu={(event) => {
						event.preventDefault();
						onContextMenu(target, event.clientX, event.clientY);
					}}
					role="group"
					aria-label={`Zielordner ${basename(target)}`}
				>
					<button
						type="button"
						class="target-chevron"
						title={expandedTargets.includes(target) ? "Zuklappen" : "Tracks anzeigen"}
						aria-label="Tracks anzeigen"
						aria-expanded={expandedTargets.includes(target)}
						data-testid="target-expand"
						onclick={() => onToggleExpand(target)}
					><DisclosureIcon open={expandedTargets.includes(target)} /></button>
					<button
						type="button"
						class="target-item"
						class:is-target={activePath === target}
						aria-pressed={activePath === target}
						title={target}
						data-testid="target-folder"
						data-target-path={target}
						onclick={() => onSelect(target)}
					>
						<span class="target-name">{basename(target)}</span>
						<small class="target-path">{target}</small>
					</button>
					<span class="target-count" data-testid="target-count"
						>{folderInfos[target]?.count ?? 0} Tracks</span
					>
					<button
						type="button"
						class="target-more"
						title={t("tooltipMenu")}
						aria-label="Kontextmenü"
						data-testid="target-menu"
						onclick={(event) => {
							const rect = event.currentTarget.getBoundingClientRect();
							onContextMenu(target, rect.left, rect.bottom);
						}}>⋯</button
					>
					<button
						type="button"
						class="target-remove"
						title={t("tooltipRemoveTarget")}
						aria-label="Zielordner entfernen"
						data-testid="target-remove"
						onclick={() => onRemove(target)}>✕</button
					>
				</div>
				{#if expandedTargets.includes(target)}
					<ul class="target-tracks" data-testid="target-tracks">
						{#each folderInfos[target]?.tracks ?? [] as item (item.name)}
							<li data-testid="target-track">
								<button
									type="button"
									class="target-track__name"
									title={t("tooltipPreview")}
									data-testid="target-preview"
									onclick={() => onPreview(target, item)}>{item.name}</button
								>
								<button
									type="button"
									class="target-play"
									title={playingPreviewName === item.name ? "Pause" : "Vorhören"}
									aria-label={`${item.name} vorhören`}
									data-testid="target-play"
									onclick={() => onPreview(target, item)}>{playingPreviewName === item.name
										? "⏸"
										: "▶"}</button
								>
								{#if item.origin}
									{@const origin = item.origin}
									<button
										type="button"
										class="target-undo"
										title={t("undoTrack")}
										aria-label={`${item.name} zurück verschieben`}
										data-testid="target-undo"
										onclick={() => onUndoTrack(origin, target)}>↩</button
									>
								{/if}
								<button
									type="button"
									class="target-discard"
									title={t("tooltipDiscard")}
									aria-label={`${item.name} löschen`}
									data-testid="target-discard"
									onclick={() => onDiscard(target, item.name)}>✕</button
								>
							</li>
						{:else}
							<li class="empty">Noch keine Tracks in diesem Zielordner.</li>
						{/each}
					</ul>
				{/if}
			</div>
		{:else}
			<p class="empty" data-testid="target-empty">
				Noch kein Zielordner. Über + einen Ordner auswählen — er kann auf einer anderen Platte
				liegen als die Datenquelle.
			</p>
		{/each}
	</div>
	<p class="hint">
		Track aus der Liste hierher ziehen (Drag & Drop = Verschieben). Aufklappen zeigt die Tracks
		im Zielordner. Der Aufklapp-Zustand wird gespeichert.
	</p>
</section>