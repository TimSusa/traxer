import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import { FolderId } from "../src/lib/enums";
import { cleanTempLibrary, makeTempLibrary } from "./test-helpers";
import { folderDepth, insideRoot, parentFolderId, walkLibrary } from "./walk";

const roots: string[] = [];
afterEach(async () => {
	for (const root of roots) await cleanTempLibrary(root);
	roots.length = 0;
});

async function fixture(): Promise<{
	root: string;
	source: { id: string; name: string; path: string; kind: "local" };
}> {
	const root = await makeTempLibrary();
	roots.push(root);
	return { root, source: { id: "dir:test", name: "Test", path: root, kind: "local" } };
}

describe("recursive walker", () => {
	it("finds audio files in nested folders and ignores non-audio and AppleDouble files", async () => {
		const { root, source } = await fixture();
		const result = await walkLibrary(root, source);
		expect(result.tracks).toHaveLength(3);
		expect(result.tracks.map((track) => track.relPath).sort()).toEqual([
			"Jazz/Take.wav",
			"Rock/Intro.wav",
			"Rock/Live/Solo.mp3",
		]);
		expect(result.folders.map((folder) => folder.id).sort()).toEqual(
			[FolderId.All, "Jazz", "Rock", "Rock/Live"].sort(),
		);
		const live = result.folders.find((folder) => folder.id === "Rock/Live");
		expect(live?.parentId).toBe("Rock");
		expect(live?.depth).toBe(2);
		expect(result.folders[0]?.trackCount).toBe(3);
	});

	it("parses WAV duration and leaves unknown durations null", async () => {
		const { root, source } = await fixture();
		const result = await walkLibrary(root, source);
		const intro = result.tracks.find((track) => track.name === "Intro.wav");
		const mp3 = result.tracks.find((track) => track.name === "Solo.mp3");
		expect(intro?.durationSec).toBeCloseTo(2, 1);
		expect(mp3?.durationSec).toBeNull();
	});

	it("keeps inode ids stable across a re-walk", async () => {
		const { root, source } = await fixture();
		const first = await walkLibrary(root, source);
		const second = await walkLibrary(root, source);
		expect(first.tracks.map((track) => track.id)).toEqual(second.tracks.map((track) => track.id));
	});

	it("computes relative folder ids and guards path confinement", async () => {
		const { root } = await fixture();
		expect(parentFolderId("Rock/Live")).toBe("Rock");
		expect(folderDepth("Rock/Live")).toBe(2);
		expect(insideRoot(root, path.join(root, "Rock"))).toBe(true);
		expect(insideRoot(root, path.join(root, "..", "etc"))).toBe(false);
		await fs.writeFile(path.join(root, "dummy.txt"), "x");
	});
});
