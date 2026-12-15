export function clampVolume(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.min(1, Math.max(0, value));
}

export function volumePercent(volume: number): number {
	return Math.round(clampVolume(volume) * 100);
}

export function playPauseLabel(playing: boolean): string {
	return playing ? "Pause" : "Play";
}

export function formatClock(seconds: number): string {
	const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
	return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function formatRemaining(currentSec: number, durationSec: number): string {
	const remaining = (Number.isFinite(durationSec) ? durationSec : 0) - currentSec;
	return `-${formatClock(remaining)}`;
}
