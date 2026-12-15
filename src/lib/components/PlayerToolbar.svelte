<script lang="ts">
import { getContext } from "svelte";
import { I18N_CONTEXT, type I18nContext } from "../i18n";
import { SwipeDirection } from "../enums";
import { TimeMode } from "../enums";
import {
	clampVolume,
	formatClock,
	formatRemaining,
	playPauseLabel,
	volumePercent,
} from "../player-state";

let {
	playing,
	volume,
	autoplay,
	enabled,
	currentTime,
	durationSec,
	timeMode,
	undoEnabled,
	onPlayPause,
	onStop,
	onVolume,
	onToggleAutoplay,
	onToggleTime,
	onUndo,
	onSwipe,
}: {
	playing: boolean;
	volume: number;
	autoplay: boolean;
	enabled: boolean;
	currentTime: number;
	durationSec: number;
	timeMode: TimeMode;
	undoEnabled: boolean;
	onPlayPause: () => void;
	onStop: () => void;
	onVolume: (value: number) => void;
	onToggleAutoplay: () => void;
	onToggleTime: () => void;
	onUndo: () => void;
	onSwipe: (direction: SwipeDirection) => void;
} = $props();

const t = getContext<I18nContext>(I18N_CONTEXT).t;

function onVolumeInput(event: Event): void {
	if (event.currentTarget instanceof HTMLInputElement) {
		onVolume(clampVolume(Number(event.currentTarget.value)));
	}
}
</script>

<div class="player-toolbar" role="toolbar" aria-label="Player-Steuerung" data-testid="player-toolbar">
	<button
		type="button"
		class="tool-btn"
		title={playPauseLabel(playing)}
		aria-label={playPauseLabel(playing)}
		data-testid="play-pause"
		data-playing={playing}
		disabled={!enabled}
		onclick={onPlayPause}
	>
		{#if playing}
			<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"
				><rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" /><rect
					x="9.5"
					y="2"
					width="3.5"
					height="12"
					rx="1"
					fill="currentColor"
				/></svg
			>
		{:else}
			<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"
				><path d="M4 2.5 L13 8 L4 13.5 Z" fill="currentColor" /></svg
			>
		{/if}
	</button>
	<button
		type="button"
		class="tool-btn"
		title={t("tooltipStop")}
		aria-label="Stop"
		data-testid="stop-btn"
		disabled={!enabled}
		onclick={onStop}
	>
		<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"
			><rect x="3" y="3" width="10" height="10" rx="1.5" fill="currentColor" /></svg
		>
	</button>

	<div class="volume-control" title="Volume">
		<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" class="volume-glyph"
			><path d="M2 6 H5 L9 2 V14 L5 10 H2 Z" fill="currentColor" /><path
				d="M11 5 Q14 8 11 11"
				fill="none"
				stroke="currentColor"
				stroke-width="1.4"
				stroke-linecap="round"
			/></svg
		>
		<input
			class="volume-slider"
			type="range"
			min="0"
			max="1"
			step="0.01"
			value={volume}
			aria-label="Lautstärke"
			data-testid="volume-slider"
			oninput={onVolumeInput}
		/>
		<span class="volume-value" data-testid="volume-value">{volumePercent(volume)}%</span>
	</div>

	<button
		type="button"
		class="time-display"
		data-testid="time-display"
		data-mode={timeMode}
		title={timeMode === TimeMode.Current ? "Restzeit anzeigen" : "Aktuelle Zeit anzeigen"}
		aria-label="Spielzeit — klicken für Restzeit"
		onclick={onToggleTime}
	>
		{#if timeMode === TimeMode.Current}
			{formatClock(currentTime)}
		{:else}
			{formatRemaining(currentTime, durationSec)}
		{/if}
	</button>

	<span class="tool-spacer"></span>

	<button
		type="button"
		class="tool-btn"
		title={t("tooltipUndo")}
		aria-label="Undo"
		data-testid="toolbar-undo"
		disabled={!undoEnabled}
		onclick={onUndo}
	>
		<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"
			><path
				d="M3 8 H10 M6 4 L3 8 L6 12"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
			/><path d="M13 4 V12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg
		>
	</button>

	<button
		type="button"
		class="autoplay-btn"
		aria-pressed={autoplay}
		title={t("tooltipAutoplay")}
		data-testid="autoplay-toggle"
		onclick={onToggleAutoplay}>Autoplay {autoplay ? "an" : "aus"}</button
	>
	<button
		type="button"
		class="tool-btn tool-btn--remove"
		title={t("tooltipRemove")}
		aria-label="Remove"
		data-testid="swipe-left"
		disabled={!enabled}
		onclick={() => onSwipe(SwipeDirection.Left)}
	>
		<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"
			><rect x="2.5" y="7" width="11" height="2" rx="1" fill="currentColor" /></svg
		>
	</button>
	<button
		type="button"
		class="tool-btn tool-btn--add"
		title={t("tooltipAdd")}
		aria-label="Add"
		data-testid="swipe-right"
		disabled={!enabled}
		onclick={() => onSwipe(SwipeDirection.Right)}
	>
		<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"
			><path
				d="M8 2.5 V13.5 M2.5 8 H13.5"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
			/></svg
		>
	</button>
</div>