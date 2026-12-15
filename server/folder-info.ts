import path from "node:path";
import fs from "node:fs/promises";
import type { FolderInfo, FolderTrack, MoveOrigin } from "../src/lib/types.ts";
import { AUDIO_EXTS } from "./config.ts";

/** Direct audio files of one destination folder; validated path comes from /api/folder-info. */
export async function readFolderInfo(
	folderPath: string,
	originLookup: (toAbsolute: string) => MoveOrigin | null = () => null,
): Promise<FolderInfo> {
	const entries = await fs.readdir(folderPath, { withFileTypes: true });
	const tracks: FolderTrack[] = [];
	for (const entry of entries) {
		if (!entry.isFile() || entry.name.startsWith(".")) continue;
		if (!(AUDIO_EXTS as readonly string[]).includes(path.extname(entry.name).toLowerCase())) {
			continue;
		}
		const stat = await fs.stat(path.join(folderPath, entry.name));
		tracks.push({
			name: entry.name,
			sizeBytes: stat.size,
			origin: originLookup(path.join(folderPath, entry.name)),
		});
	}
	tracks.sort((left, right) => left.name.localeCompare(right.name, "de"));
	return { count: tracks.length, tracks };
}
