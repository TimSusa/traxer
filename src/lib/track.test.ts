import { describe, expect, it } from "vitest";
import { BinFolderName } from "./enums";
import { AUDIO_EXTENSIONS, binPathFor, formatDuration, isAudioFile } from "./track";

describe("track", () => {
	it("recognises common audio formats case-insensitively", () => {
		expect(isAudioFile("Song.MP3")).toBe(true);
		expect(isAudioFile("Take.flac")).toBe(true);
		expect(isAudioFile("notes.txt")).toBe(false);
		expect(AUDIO_EXTENSIONS).toContain(".wav");
	});
	it("formats duration and unknown duration", () => {
		expect(formatDuration(125)).toBe("2:05");
		expect(formatDuration(0)).toBe("0:00");
		expect(formatDuration(null)).toBe("—");
	});
	it("builds a BIN destination path", () => {
		expect(binPathFor("Take.mp3")).toBe(`${BinFolderName}/Take.mp3`);
	});
});
