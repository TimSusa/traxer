import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";

const run = promisify(execFile);

export const TrashCommand = "/usr/bin/trash";
const StopOnErrorFlag = "-s";
const VerboseFlag = "-v";
const MovedLine = /^# Moved ".*" to "(.+)"\s*$/gm;
const FirstMovedLine = /^# Moved ".*" to "(.+)"\s*$/m;

/** macOS 15+ ships the official Trash CLI. */
export const isOsTrashAvailable = process.platform === "darwin" && existsSync(TrashCommand);

/** The CLI reports the exact destination, including collision suffixes and volume trash. */
export function parseTrashDestination(stdout: string): string | null {
	return FirstMovedLine.exec(stdout)?.[1] ?? null;
}

async function runTrash(absolutePaths: readonly string[]): Promise<string[]> {
	const { stdout } = await run(TrashCommand, [StopOnErrorFlag, VerboseFlag, ...absolutePaths]);
	const destinations = [...stdout.matchAll(MovedLine)]
		.map((match) => match[1] ?? "")
		.filter(Boolean);
	if (destinations.length !== absolutePaths.length) {
		throw new Error("Papierkorb-Zielpfad fehlt");
	}
	return destinations;
}

/** Move one file into the OS Trash and return its new absolute path. */
export async function trashFile(absolutePath: string): Promise<string> {
	if (!isOsTrashAvailable) {
		throw new Error("Betriebssystem-Papierkorb nur auf macOS 15+ verfügbar");
	}
	const [destination] = await runTrash([absolutePath]);
	if (!destination) throw new Error("Papierkorb-Zielpfad fehlt");
	return destination;
}

/**
 * OS Trash for the whole batch, or null when it is genuinely unavailable.
 * A caller may then fall back to a visible BIN folder; a half-moved batch is an error.
 */
export async function tryTrashFiles(
	absolutePaths: readonly string[],
): Promise<readonly string[] | null> {
	if (!isOsTrashAvailable || absolutePaths.length === 0) return null;
	try {
		return await runTrash(absolutePaths);
	} catch {
		if (absolutePaths.some((file) => !existsSync(file))) {
			throw new Error("Datei im Papierkorb, Zielpfad unbekannt");
		}
		return null;
	}
}
