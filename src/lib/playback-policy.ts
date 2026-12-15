export function startOnReady(autoplay: boolean): number | null {
	return autoplay ? 0 : null;
}

export function seekStart(timeSec: number): number {
	return Math.max(0, timeSec);
}
