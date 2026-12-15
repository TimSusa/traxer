<script lang="ts">
import { SwipeDirection, TimeMode, TrackStatus } from "../enums";
import { StatusLabel } from "../labels";
import { formatDuration } from "../track";
import type { Track } from "../types";
import PlayerToolbar from "./PlayerToolbar.svelte";
import WaveformPlayer from "./WaveformPlayer.svelte";

let {
	track,
	status,
	enabled,
	waveformUrl,
	waveformError,
	autoplay,
	volume,
	playing,
	currentTime,
	durationSec,
	timeMode,
	undoEnabled,
	onSwipe,
	onWaveformReady,
	onWaveformError,
	onWaveformSeek,
	onToggleAutoplay,
	onVolumeChange,
	onPlayingChange,
	onTimeUpdate,
	onToggleTime,
	onUndo,
}: {
	track: Track | null;
	status: TrackStatus;
	enabled: boolean;
	waveformUrl: string | null;
	waveformError: string | null;
	autoplay: boolean;
	volume: number;
	playing: boolean;
	currentTime: number;
	durationSec: number;
	timeMode: TimeMode;
	undoEnabled: boolean;
	onSwipe: (direction: SwipeDirection) => void;
	onWaveformReady: (durationSec: number) => void;
	onWaveformError: (message: string) => void;
	onWaveformSeek: (timeSec: number) => void;
	onToggleAutoplay: () => void;
	onVolumeChange: (value: number) => void;
	onPlayingChange: (playing: boolean) => void;
	onTimeUpdate: (timeSec: number) => void;
	onToggleTime: () => void;
	onUndo: () => void;
} = $props();

let waveform: { playPause(): void; stop(): void } | null = $state(null);

export function togglePlay(): void {
	waveform?.playPause();
}

export function stopPlayback(): void {
	waveform?.stop();
}
</script>

<section class="player-dock panel" data-testid="player-dock" aria-label="Player">
	<div class="panel__head player-head">
		<h2 class="panel__title">Player</h2>
		<span class="status-badge" data-status={status}>{StatusLabel[status]}</span>
	</div>

	<div class="swipe-surface swipe-surface--passive" data-testid="swipe-surface">
		{#if track}
			<p class="track-name" data-testid="track-name">{track.name}</p>
			<p class="track-meta">
				{formatDuration(track.durationSec)} · {(track.sizeBytes / 1_048_576).toFixed(1)} MB ·
				{track.folderId}
			</p>
		{:else}
			<div class="empty"><p>Keine Quelle ausgewählt.</p></div>
		{/if}
	</div>

	<div class="waveform-area">
		{#if waveformUrl && track}
			<WaveformPlayer
				bind:this={waveform}
				url={waveformUrl}
				{autoplay}
				{volume}
				onReady={onWaveformReady}
				onError={onWaveformError}
				onSeek={onWaveformSeek}
				onPlayingChange={onPlayingChange}
				onTimeUpdate={onTimeUpdate}
			/>
			<p class="waveform-caption">
				Waveform aus dekodiertem Audio · wavesurfer.js · {track.relPath}
			</p>
		{:else}
			<div class="decode-error" data-testid="decode-error">
				{waveformError ?? "Keine Audiodatei geladen"}
			</div>
		{/if}
	</div>

	<PlayerToolbar
		{playing}
		{volume}
		{autoplay}
		{enabled}
		currentTime={currentTime}
		durationSec={durationSec}
		timeMode={timeMode}
		undoEnabled={undoEnabled}
		onToggleTime={onToggleTime}
		onUndo={onUndo}
		onPlayPause={() => waveform?.playPause()}
		onStop={() => waveform?.stop()}
		onVolume={onVolumeChange}
		onToggleAutoplay={onToggleAutoplay}
		onSwipe={onSwipe}
	/>
	<p class="hint player-hint">
		In der Liste wischen: nach links entfernen, nach rechts behalten. Klick in die Waveform
		springt an die Stelle.
	</p>
</section>
