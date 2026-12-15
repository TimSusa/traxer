import { NavigationDirection } from "./enums";
import type { SourceInfo, Track } from "./types";

export function sourceIdOf(value: SourceInfo | null): string | null {
	return value?.id ?? null;
}

export function stepTrackId(
	tracks: readonly Track[],
	currentId: string | null,
	direction: NavigationDirection,
): string | null {
	if (tracks.length === 0) return null;
	const index = currentId === null ? -1 : tracks.findIndex((track) => track.id === currentId);
	const delta = direction === NavigationDirection.Up ? -1 : 1;
	const next =
		index === -1
			? delta > 0
				? 0
				: tracks.length - 1
			: (index + delta + tracks.length) % tracks.length;
	return tracks[next]?.id ?? null;
}

export function isFormTarget(target: EventTarget | null): boolean {
	return (
		target instanceof HTMLElement &&
		target.closest("input, select, textarea, [contenteditable='true']") !== null
	);
}
