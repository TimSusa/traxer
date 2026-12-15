/**
 * Chrome/Safari leave a WebAudio AudioContext suspended until the document has
 * seen a real user gesture. Starting playback from a load callback without that
 * gesture only emits "play" while the context clock never advances.
 */
export function startOnReady(autoplay: boolean, canPlayAudio: boolean): number | null {
	return autoplay && canPlayAudio ? 0 : null;
}

export function seekStart(timeSec: number): number {
	return Math.max(0, timeSec);
}
