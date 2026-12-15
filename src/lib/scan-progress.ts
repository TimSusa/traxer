import { MaxWalkDirs } from "./enums";
import type { ScanProgress } from "./types";

export const EMPTY_SCAN_PROGRESS: ScanProgress = {
	scannedDirs: 0,
	tracks: 0,
	folders: 0,
};

export function progressPercent(progress: ScanProgress): number {
	return Math.min(100, Math.round((progress.scannedDirs / MaxWalkDirs) * 100));
}

export function formatScanProgress(progress: ScanProgress): string {
	return `${progress.scannedDirs} Ordner · ${progress.tracks} Audiodateien · ${progress.folders} Unterordner`;
}
