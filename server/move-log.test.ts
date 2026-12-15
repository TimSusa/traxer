import path from "node:path";
import { describe, expect, it } from "vitest";
import { ProviderId } from "../src/lib/enums.ts";
import type { MoveReceipt } from "../src/lib/types.ts";
import { forgetMoves, originFor, recordMoves } from "./move-log.ts";

const root = "/Users/me/Music";

function receipt(to: string): MoveReceipt {
	return { trackId: "ino-1", from: "Ambient/a.mp3", to, provider: ProviderId.Http };
}

describe("move log", () => {
	it("records relative and absolute destinations as absolute origins", () => {
		const log = new Map();
		recordMoves(log, [receipt("Jazz/a.mp3")], root);
		expect(originFor(log, path.join(root, "Jazz", "a.mp3"))).toEqual({
			trackId: "ino-1",
			fromAbsolute: path.join(root, "Ambient", "a.mp3"),
			toAbsolute: path.join(root, "Jazz", "a.mp3"),
		});
		const absolute = "/Volumes/Pioneer/Sorted/a.mp3";
		recordMoves(log, [receipt(absolute)], root);
		expect(originFor(log, absolute)?.toAbsolute).toBe(absolute);
	});

	it("forgets origins on undo and returns null for unknown files", () => {
		const log = new Map();
		recordMoves(log, [receipt("Jazz/a.mp3")], root);
		const toAbsolute = path.join(root, "Jazz", "a.mp3");
		expect(originFor(log, path.join(root, "Jazz", "other.mp3"))).toBeNull();
		forgetMoves(log, [receipt("Jazz/a.mp3")], root);
		expect(originFor(log, toAbsolute)).toBeNull();
	});
});
