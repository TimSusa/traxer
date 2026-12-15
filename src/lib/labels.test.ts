import { describe, expect, it } from "vitest";
import { Decision, SourceNodeKind, SwipeDirection, TrackStatus } from "./enums";
import { DecisionLabel, SourceNodeKindLabel, StatusLabel, SwipeLabel } from "./labels";

describe("labels", () => {
	it("labels every source node kind", () => {
		for (const kind of Object.values(SourceNodeKind)) {
			expect(SourceNodeKindLabel[kind].length).toBeGreaterThan(0);
		}
	});
	it("labels every status, mode, decision and direction", () => {
		for (const status of Object.values(TrackStatus))
			expect(StatusLabel[status].length).toBeGreaterThan(0);
		for (const decision of Object.values(Decision))
			expect(DecisionLabel[decision].length).toBeGreaterThan(0);
		for (const direction of Object.values(SwipeDirection))
			expect(SwipeLabel[direction].length).toBeGreaterThan(0);
	});
});
