import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { isInOsTrash } from "../src/lib/trash";
import { isOsTrashAvailable, parseTrashDestination, trashFile } from "./trash";

const tempDirs: string[] = [];
afterEach(async () => {
	for (const dir of tempDirs) await fs.rm(dir, { recursive: true, force: true });
	tempDirs.length = 0;
});

describe("OS trash", () => {
	it("reads the destination path from the verbose trash output", () => {
		expect(
			parseTrashDestination(
				'# Moved "/Volumes/Pioneer/tmp/A.mp3" to "/Volumes/Pioneer/.Trashes/501/A.mp3"\n',
			),
		).toBe("/Volumes/Pioneer/.Trashes/501/A.mp3");
		expect(parseTrashDestination("")).toBeNull();
	});

	it("accepts only real home and volume trash paths", () => {
		expect(isInOsTrash("/Users/tim/.Trash/A.mp3", "/Users/tim", "/Volumes")).toBe(true);
		expect(isInOsTrash("/Volumes/Pioneer/.Trashes/501/A.mp3", "/Users/tim", "/Volumes")).toBe(true);
		expect(isInOsTrash("/Volumes/Pioneer/tmp/A.mp3", "/Users/tim", "/Volumes")).toBe(false);
		expect(isInOsTrash("/Users/tim/Music/A.mp3", "/Users/tim", "/Volumes")).toBe(false);
	});

	it.skipIf(!isOsTrashAvailable)(
		"moves a real file into the Trash and reports its exact path",
		async () => {
			const dir = await fs.mkdtemp(path.join(os.tmpdir(), "traxer-trash-"));
			tempDirs.push(dir);
			const file = path.join(dir, "Probe.wav");
			await fs.writeFile(file, "probe");
			const destination = await trashFile(file);
			expect(path.isAbsolute(destination)).toBe(true);
			expect(isInOsTrash(destination, os.homedir(), "/Volumes")).toBe(true);
			await expect(fs.access(file)).rejects.toThrow();
			await fs.access(destination);
			await fs.rename(destination, file);
		},
	);
});
