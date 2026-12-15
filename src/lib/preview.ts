/** Waveform source for a file inside a destination folder (no walk index id). */
export function mediaUrlForPath(folderPath: string, name: string): string {
	return `/api/media?path=${encodeURIComponent(`${folderPath}/${name}`)}`;
}

export function fileNameFromPath(value: string): string {
	return value.split("/").filter(Boolean).pop() ?? value;
}
