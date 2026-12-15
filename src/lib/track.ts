import { BinFolderName } from "./enums";

export const AUDIO_EXTENSIONS = [
	".mp3",
	".wav",
	".aiff",
	".aif",
	".flac",
	".m4a",
	".aac",
	".ogg",
	".oga",
	".opus",
	".wma",
	".alac",
	".caf",
] as const;

export function isAudioFile(name: string): boolean {
	const lower = name.toLowerCase();
	return AUDIO_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

export function formatDuration(seconds: number | null): string {
	if (seconds === null) return "—";
	const safe = Math.max(0, Math.floor(seconds));
	return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

export function binPathFor(name: string): string {
	return `${BinFolderName}/${name}`;
}
