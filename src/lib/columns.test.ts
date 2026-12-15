import { describe, expect, it } from "vitest";
import { resizeColumn } from "./columns";

describe("resizeColumn", () => {
	it("widens a column by the horizontal drag delta", () => {
		expect(resizeColumn({ track: 300 }, "track", 60)).toEqual({ track: 360 });
		expect(resizeColumn({ track: 300 }, "track", -80)).toEqual({ track: 220 });
	});
	it("never shrinks a column below the minimum and leaves other columns alone", () => {
		expect(resizeColumn({ track: 300, status: 110 }, "track", -999)).toEqual({
			track: 60,
			status: 110,
		});
	});
});
