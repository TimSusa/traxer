<script lang="ts">
import { getContext } from "svelte";
import { I18N_CONTEXT, type I18nContext } from "../i18n";
import { ContextMenuHeightPx, ContextMenuWidthPx, OrganizeMode } from "../enums";

let {
	x,
	y,
	count,
	showOrganize,
	targetLabel,
	favoritePath,
	favoriteActive,
	onToggleFavorite,
	onChoose,
	onMoveToTarget,
	onReveal,
	onClose,
}: {
	x: number;
	y: number;
	count: number;
	showOrganize: boolean;
	targetLabel: string | null;
	favoritePath: string | null;
	favoriteActive: boolean;
	onToggleFavorite: () => void;
	onChoose: (mode: OrganizeMode) => void;
	onMoveToTarget: () => void;
	onReveal: () => void;
	onClose: () => void;
} = $props();

const t = getContext<I18nContext>(I18N_CONTEXT).t;

function onKeydown(event: KeyboardEvent): void {
	if (event.key === "Escape") onClose();
}
</script>

<button
	type="button"
	class="context-backdrop"
	aria-label="Kontextmenü schließen"
	onclick={onClose}
></button>
<div
	class="context-menu"
	role="menu"
	aria-label="Organisieren"
	data-testid="context-menu"
	style:left={`${Math.max(8, Math.min(x, window.innerWidth - ContextMenuWidthPx - 8))}px`}
	style:top={`${Math.max(8, Math.min(y, window.innerHeight - ContextMenuHeightPx - 8))}px`}
>
	<p class="context-head">{showOrganize ? `${count} Tracks ausgewählt` : "Datenquelle"}</p>
	{#if showOrganize}
	<button
		type="button"
		class="context-item"
		role="menuitem"
		data-testid="menu-create-folder"
		title={t("tooltipCreateFolder")}
		onclick={() => onChoose(OrganizeMode.CreateFolder)}
	>
		<span>Neuen Ordner erstellen …</span>
		<small>Name + Ort frei wählen</small>
	</button>
	<button
		type="button"
		class="context-item"
		role="menuitem"
		data-testid="menu-move-existing"
		title={t("tooltipMoveExisting")}
		onclick={() => onChoose(OrganizeMode.MoveToExisting)}
	>
		<span>In vorhandenen Ordner verschieben …</span>
		<small>Zielordner auswählen</small>
	</button>
	{/if}
	{#if showOrganize && targetLabel}
		<button
			type="button"
			class="context-item"
			role="menuitem"
			title={`Gewähltes Ziel: ${targetLabel}`}
			data-testid="menu-move-target"
			onclick={onMoveToTarget}
		>
			<span>In gewählten Zielordner verschieben</span>
			<small>{targetLabel}</small>
		</button>
	{/if}
	{#if favoritePath}
		<button
			type="button"
			class="context-item"
			role="menuitem"
			data-testid="menu-favorite"
		title={t("addFavorite")}
			onclick={onToggleFavorite}
		>
			<span>{favoriteActive ? "☆ Favorit entfernen" : "★ Als Favorit hinzufügen"}</span>
			<small>{favoritePath}</small>
		</button>
	{/if}
	<button
		type="button"
		class="context-item"
		role="menuitem"
		title={t("tooltipReveal")}
		data-testid="menu-reveal"
		onclick={onReveal}
	>
		<span>Im Finder zeigen</span>
		<small>Reveal in Finder · öffnet den Ordner / Track</small>
	</button>
</div>

<svelte:window onkeydown={onKeydown} />