import { Decision, TrackStatus } from "./enums";
import type { DecisionRecord, LibraryState, MoveReceipt, Stats, Track } from "./types";

/** Moved tracks stay out of the list even when the re-walk finds them at their new path. */
export function withoutMoved(
	tracks: readonly Track[],
	hiddenIds: readonly string[],
): readonly Track[] {
	const hidden = new Set(hiddenIds);
	return hidden.size === 0 ? tracks : tracks.filter((track) => !hidden.has(track.id));
}

export function initialLibrary(tracks: readonly Track[]): LibraryState {
	return { tracks, decisions: {}, heard: [], history: [] };
}

/** Playback alone marks a track as heard, without forcing a keep/reject decision. */
export function markHeard(state: LibraryState, trackId: string): LibraryState {
	if (state.heard.includes(trackId)) return state;
	return {
		tracks: state.tracks,
		decisions: state.decisions,
		heard: [...state.heard, trackId],
		history: state.history,
	};
}

export function decide(
	state: LibraryState,
	trackId: string,
	decision: Decision,
	receipt: MoveReceipt | null,
): LibraryState {
	if (!state.tracks.some((track) => track.id === trackId)) return state;
	const record: DecisionRecord = { trackId, decision, receipt };
	return {
		tracks: state.tracks,
		decisions: { ...state.decisions, [trackId]: decision },
		heard: state.heard,
		history: [...state.history, record],
	};
}

export function lastDecision(state: LibraryState): DecisionRecord | null {
	return state.history[state.history.length - 1] ?? null;
}

export function undo(state: LibraryState): LibraryState {
	const last = lastDecision(state);
	if (!last) return state;
	const decisions: Record<string, Decision> = { ...state.decisions };
	delete decisions[last.trackId];
	return {
		tracks: state.tracks,
		decisions,
		heard: state.heard,
		history: state.history.slice(0, -1),
	};
}

export function statusFor(state: LibraryState, trackId: string): TrackStatus {
	const decision = state.decisions[trackId];
	if (decision === undefined) {
		return state.heard.includes(trackId) ? TrackStatus.Heard : TrackStatus.Unheard;
	}
	return decision === Decision.Keep ? TrackStatus.HeardPositive : TrackStatus.HeardNegative;
}

export function isRejected(state: LibraryState, trackId: string): boolean {
	return statusFor(state, trackId) === TrackStatus.HeardNegative;
}

export function statsFor(state: LibraryState): Stats {
	let positive = 0;
	let negative = 0;
	for (const decision of Object.values(state.decisions)) {
		if (decision === Decision.Keep) positive += 1;
		else negative += 1;
	}
	const heard = new Set([...Object.keys(state.decisions), ...state.heard]).size;
	return {
		total: state.tracks.length,
		heard,
		positive,
		negative,
		unheard: state.tracks.length - heard,
	};
}

/** First undecided track at or after `fromIndex`, wrapping around. */
export function undecidedFrom(state: LibraryState, fromIndex: number): number | null {
	const total = state.tracks.length;
	for (let offset = 0; offset < total; offset += 1) {
		const index = (fromIndex + offset) % total;
		const track = state.tracks[index];
		if (track && state.decisions[track.id] === undefined) return index;
	}
	return null;
}

/** Next undecided track strictly after `fromIndex`, wrapping around. */
export function nextUndecided(state: LibraryState, fromIndex: number): number | null {
	return undecidedFrom(state, fromIndex + 1);
}
