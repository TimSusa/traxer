import { describe, expect, it } from "vitest";
import { VirtualOverscan, VirtualRowHeightPx } from "./enums";
import { virtualWindow } from "./virtual-window";

const H = VirtualRowHeightPx;
const O = VirtualOverscan;

describe("virtual window", () => {
	it("renders only the visible slice for a large list", () => {
		const view = virtualWindow(20_000, 0, 500, H, O);
		expect(view.start).toBe(0);
		expect(view.end).toBe(Math.ceil(500 / H) + O * 2);
		expect(view.padTop).toBe(0);
		expect(view.padBottom).toBe((20_000 - view.end) * H);
		expect(view.end - view.start).toBeLessThan(30);
	});
	it("moves the window with the scroll position", () => {
		const view = virtualWindow(2000, 10_000, 500, H, O);
		expect(view.start).toBe(Math.floor(10_000 / H) - O);
		expect(view.padTop).toBe(view.start * H);
		expect(view.end).toBeGreaterThan(view.start);
	});
	it("clamps near the end and for empty lists", () => {
		expect(virtualWindow(10, 100_000, 500, H, O).end).toBe(10);
		expect(virtualWindow(0, 0, 500, H, O)).toEqual({
			start: 0,
			end: 0,
			padTop: 0,
			padBottom: 0,
		});
	});
});
