import { describe, expect, it } from "vitest";
import { seekStart, startOnReady } from "./playback-policy";

describe("playback policy", () => {
	it("starts from the beginning only when autoplay is on", () => {
		expect(startOnReady(true, true)).toBe(0);
		expect(startOnReady(false, true)).toBeNull();
	});
	it("defers autoplay on a cold load with no user gesture", () => {
		expect(startOnReady(true, false)).toBeNull();
	});
	it("seeks to a clicked waveform position and clamps negatives", () => {
		expect(seekStart(42.5)).toBe(42.5);
		expect(seekStart(-3)).toBe(0);
		expect(seekStart(0)).toBe(0);
	});
});
