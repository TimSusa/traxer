import { MaxDecodeBytes } from "./enums";

const BytesPerMegabyte = 1_048_576;

/** The whole file is fetched and decoded into PCM, capped at the browser's 2 GiB ArrayBuffer ceiling. */
export function canDecode(sizeBytes: number): boolean {
	return sizeBytes <= MaxDecodeBytes;
}

export function oversizeMessage(sizeBytes: number): string {
	const limitMb = Math.round(MaxDecodeBytes / BytesPerMegabyte);
	const sizeMb = Math.round(sizeBytes / BytesPerMegabyte);
	return `Zu gross zum Dekodieren (${sizeMb} MB, Maximum ${limitMb} MB)`;
}
