import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readFolderInfo } from "./folder-info.ts";
import type { MoveOrigin } from "../src/lib/types.ts";

describe("readFolderInfo", () => {
	it("counts and lists direct audio files, ignoring hidden, non-audio and nested entries", async () => {
		const dir = await fs.mkdtemp(path.join(os.tmpdir(), "traxer-info-"));
		try {
			await fs.writeFile(path.join(dir, "a.mp3"), "x");
			await fs.writeFile(path.join(dir, "b.WAV"), "xx");
			await fs.writeFile(path.join(dir, "._a.mp3"), "x");
			await fs.writeFile(path.join(dir, "notes.txt"), "x");
			await fs.mkdir(path.join(dir, "Sub"));
			await fs.writeFile(path.join(dir, "Sub", "nested.mp3"), "x");
			const info = await readFolderInfo(dir);
			expect(info.count).toBe(2);
			expect(info.tracks.map((track) => track.name)).toEqual(["a.mp3", "b.WAV"]);
			expect(info.tracks[0]?.sizeBytes).toBe(1);
			expect(info.tracks[0]?.origin).toBeNull();
		} finally {
			await fs.rm(dir, { recursive: true, force: true });
		}
	});

	it("attaches the move origin when a track was moved here", async () => {
		const dir = await fs.mkdtemp(path.join(os.tmpdir(), "traxer-info-"));
		try {
			await fs.writeFile(path.join(dir, "a.mp3"), "x");
			const origin: MoveOrigin = {
				trackId: "ino-1",
				fromAbsolute: "/elsewhere/a.mp3",
				toAbsolute: path.join(dir, "a.mp3"),
			};
			const lookup = (toAbsolute: string) =>
				toAbsolute === path.join(dir, "a.mp3") ? origin : null;
			const info = await readFolderInfo(dir, lookup);
			expect(info.tracks[0]?.origin).toEqual(origin);
			expect((await readFolderInfo(dir)).tracks[0]?.origin).toBeNull();
		} finally {
			await fs.rm(dir, { recursive: true, force: true });
		}
	});
	it("returns an empty folder info", async () => {
		const dir = await fs.mkdtemp(path.join(os.tmpdir(), "traxer-info-"));
		try {
			expect(await readFolderInfo(dir)).toEqual({ count: 0, tracks: [] });
		} finally {
			await fs.rm(dir, { recursive: true, force: true });
		}
	});
});
