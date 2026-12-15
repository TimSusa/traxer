import { describe, expect, it } from "vitest";
import { NavigationDirection, Requirement } from "./enums";
import { isFormTarget, sourceIdOf, stepTrackId } from "./navigation";
import { makeTrack } from "../test/fixtures";

const tracks = [makeTrack({ id: "a" }), makeTrack({ id: "b" }), makeTrack({ id: "c" })];

describe("navigation", () => {
	it("steps through the visible list with wrap-around", () => {
		expect(stepTrackId(tracks, "a", NavigationDirection.Down)).toBe("b");
		expect(stepTrackId(tracks, "c", NavigationDirection.Down)).toBe("a");
		expect(stepTrackId(tracks, "a", NavigationDirection.Up)).toBe("c");
		expect(stepTrackId(tracks, "b", NavigationDirection.Up)).toBe("a");
	});
	it("starts at the first or last track when nothing is selected", () => {
		expect(stepTrackId(tracks, null, NavigationDirection.Down)).toBe("a");
		expect(stepTrackId(tracks, null, NavigationDirection.Up)).toBe("c");
	});
	it("falls back to the first track for an unknown id", () => {
		expect(stepTrackId(tracks, "missing", NavigationDirection.Down)).toBe("a");
	});
	it("returns null for an empty list", () => {
		expect(stepTrackId([], "a", NavigationDirection.Down)).toBeNull();
	});
	it("ignores typing in form elements", () => {
		expect(isFormTarget(document.createElement("input"))).toBe(true);
		expect(isFormTarget(document.createElement("select"))).toBe(true);
		expect(isFormTarget(document.createElement("div"))).toBe(false);
		expect(isFormTarget(null)).toBe(false);
	});
	it("reads the active source id through one helper", () => {
		expect(sourceIdOf(null)).toBeNull();
		expect(sourceIdOf({ id: "dir:x", name: "X", path: "/x", kind: "local" })).toBe("dir:x");
	});
	it("records the single expert mode requirement", () => {
		expect(Requirement.R15).toBe("R-15");
	});
});
