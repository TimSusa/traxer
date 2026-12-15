import { describe, expect, it } from "vitest";
import { canDecode, oversizeMessage } from "./decode-limit";
import { MaxDecodeBytes } from "./enums";

describe("decode limit", () => {
	it("admits WAV files above 200 MB", () => {
		expect(canDecode(220 * 1024 * 1024)).toBe(true);
		expect(canDecode(1024 * 1024 * 1024)).toBe(true);
	});
	it("stops exactly at the 2 GiB ArrayBuffer ceiling", () => {
		expect(canDecode(MaxDecodeBytes)).toBe(true);
		expect(canDecode(MaxDecodeBytes + 1)).toBe(false);
	});
	it("names the real limit instead of a P2 hint", () => {
		const message = oversizeMessage(MaxDecodeBytes + 1);
		expect(message).toContain("Maximum 2048 MB");
		expect(message).not.toContain("P2");
	});
});
