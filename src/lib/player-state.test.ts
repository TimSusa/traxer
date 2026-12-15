import { describe, expect, it } from "vitest";
import {
	clampVolume,
	formatClock,
	formatRemaining,
	playPauseLabel,
	volumePercent,
} from "./player-state";

describe("player state", () => {
	it("clamps volume into 0..1 and rejects NaN", () => {
		expect(clampVolume(0.8)).toBe(0.8);
		expect(clampVolume(-2)).toBe(0);
		expect(clampVolume(5)).toBe(1);
		expect(clampVolume(Number.NaN)).toBe(0);
	});
	it("formats clock time and remaining time", () => {
		expect(formatClock(0)).toBe("0:00");
		expect(formatClock(65.4)).toBe("1:05");
		expect(formatRemaining(30, 125)).toBe("-1:35");
	});
	it("maps volume and playing state to UI values", () => {
		expect(volumePercent(0.42)).toBe(42);
		expect(volumePercent(1)).toBe(100);
		expect(playPauseLabel(true)).toBe("Pause");
		expect(playPauseLabel(false)).toBe("Play");
	});
});
