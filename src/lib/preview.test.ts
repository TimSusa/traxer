import { describe, expect, it } from "vitest";
import { fileNameFromPath, mediaUrlForPath } from "./preview";

describe("mediaUrlForPath", () => {
	it("builds an encoded path-based media url for destination previews", () => {
		expect(mediaUrlForPath("/Volumes/Pioneer/My Sets", "Track #1.mp3")).toBe(
			"/api/media?path=%2FVolumes%2FPioneer%2FMy%20Sets%2FTrack%20%231.mp3",
		);
	});
	it("returns the file name for a preview path", () => {
		expect(fileNameFromPath("/a/b/Track #1.mp3")).toBe("Track #1.mp3");
	});
	it("keeps simple paths readable", () => {
		expect(mediaUrlForPath("/a/b", "x.wav")).toBe("/api/media?path=%2Fa%2Fb%2Fx.wav");
	});
});
