import { describe, expect, it } from "vitest";
import { Decision, ProviderId, TrackStatus } from "./enums";
import { makeTrack } from "../test/fixtures";
import {
	decide,
	initialLibrary,
	isRejected,
	lastDecision,
	markHeard,
	nextUndecided,
	statsFor,
	statusFor,
	undecidedFrom,
	undo,
	withoutMoved,
} from "./decisions";
import type { MoveReceipt } from "./types";

const tracks = [makeTrack({ id: "a" }), makeTrack({ id: "b" }), makeTrack({ id: "c" })];
const receipt: MoveReceipt = {
	trackId: "b",
	from: "b",
	to: "/Users/tim/.Trash/b",
	provider: ProviderId.Http,
};

describe("decision engine", () => {
	it("marks a playing track heard and lets a decision win", () => {
		const heard = markHeard(initialLibrary(tracks), "a");
		expect(statusFor(heard, "a")).toBe(TrackStatus.Heard);
		expect(statusFor(heard, "b")).toBe(TrackStatus.Unheard);
		const decided = decide(heard, "a", Decision.Keep, null);
		expect(statusFor(decided, "a")).toBe(TrackStatus.HeardPositive);
		expect(statsFor(heard).heard).toBe(1);
	});
	it("remembers heard for a moved-away track so it survives an undo", () => {
		const initial = initialLibrary([makeTrack({ id: "a" })]);
		const heard = markHeard(initial, "ino-moved");
		expect(statusFor(heard, "ino-moved")).toBe(TrackStatus.Heard);
	});
	it("removes moved tracks from the visible library and restores them on undo", () => {
		const hidden = ["a", "c"];
		expect(withoutMoved(tracks, hidden).map((track) => track.id)).toEqual(["b"]);
		expect(withoutMoved(tracks, []).map((track) => track.id)).toEqual(["a", "b", "c"]);
	});
	it("keeps the decision and undo history when a move snapshot replaces the track list", () => {
		const initial = initialLibrary([makeTrack({ id: "a" })]);
		const decided = decide(initial, "a", Decision.Reject, null);
		const refreshed = {
			tracks: [makeTrack({ id: "b" })],
			decisions: decided.decisions,
			heard: decided.heard,
			history: decided.history,
		};
		expect(statsFor(refreshed).negative).toBe(1);
		expect(lastDecision(refreshed)?.trackId).toBe("a");
	});
	it("starts with every track unheard", () => {
		const state = initialLibrary(tracks);
		expect(statsFor(state)).toEqual({
			total: 3,
			heard: 0,
			positive: 0,
			negative: 0,
			unheard: 3,
		});
		expect(statusFor(state, "a")).toBe(TrackStatus.Unheard);
	});
	it("records a keep as heard-positive", () => {
		const state = decide(initialLibrary(tracks), "a", Decision.Keep, null);
		expect(statusFor(state, "a")).toBe(TrackStatus.HeardPositive);
		expect(statsFor(state).positive).toBe(1);
		expect(state.history).toHaveLength(1);
	});
	it("records a reject with a Trash receipt as heard-negative", () => {
		const state = decide(initialLibrary(tracks), "b", Decision.Reject, receipt);
		expect(statusFor(state, "b")).toBe(TrackStatus.HeardNegative);
		expect(isRejected(state, "b")).toBe(true);
		expect(lastDecision(state)?.receipt).toEqual(receipt);
	});
	it("undoes the last decision and restores unheard", () => {
		const decided = decide(initialLibrary(tracks), "b", Decision.Reject, receipt);
		const state = undo(decided);
		expect(statusFor(state, "b")).toBe(TrackStatus.Unheard);
		expect(isRejected(state, "b")).toBe(false);
		expect(state.history).toHaveLength(0);
		expect(lastDecision(state)).toBeNull();
	});
	it("keeps the cursor on the track that slid into a removed slot", () => {
		const state = initialLibrary(tracks);
		expect(undecidedFrom(state, 1)).toBe(1);
		expect(undecidedFrom(state, 3)).toBe(0);
		const decided = decide(state, "b", Decision.Reject, null);
		expect(undecidedFrom(decided, 1)).toBe(2);
		expect(nextUndecided(decided, 1)).toBe(2);
	});
	it("skips decided tracks and wraps around", () => {
		const state = decide(initialLibrary(tracks), "a", Decision.Keep, null);
		expect(nextUndecided(state, 0)).toBe(1);
		expect(nextUndecided(state, 2)).toBe(1);
	});
	it("returns null when everything is decided", () => {
		let state = initialLibrary(tracks);
		for (const track of tracks) state = decide(state, track.id, Decision.Keep, null);
		expect(nextUndecided(state, 0)).toBeNull();
	});
	it("ignores unknown ids and undo on an empty history", () => {
		const state = initialLibrary(tracks);
		expect(decide(state, "missing", Decision.Keep, null)).toBe(state);
		expect(undo(state)).toBe(state);
	});
});
