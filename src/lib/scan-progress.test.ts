import { describe, expect, it } from "vitest";
import { MaxWalkDirs } from "./enums";
import { EMPTY_SCAN_PROGRESS, formatScanProgress, progressPercent } from "./scan-progress";

describe("scan progress", () => {
	it("starts at zero and stays within 0..100", () => {
		expect(progressPercent(EMPTY_SCAN_PROGRESS)).toBe(0);
		expect(progressPercent({ scannedDirs: MaxWalkDirs, tracks: 10, folders: 400 })).toBe(100);
		expect(progressPercent({ scannedDirs: 9999, tracks: 10, folders: 400 })).toBe(100);
		expect(progressPercent({ scannedDirs: MaxWalkDirs / 2, tracks: 0, folders: 0 })).toBe(50);
	});
	it("formats real counters for the user", () => {
		expect(formatScanProgress({ scannedDirs: 128, tracks: 342, folders: 96 })).toBe(
			"128 Ordner · 342 Audiodateien · 96 Unterordner",
		);
	});
});
