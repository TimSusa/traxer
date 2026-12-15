import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseWorkspace, type WorkspaceState } from "../src/lib/workspace-state.ts";

export const WORKSPACE_DIR = join(homedir(), "Library", "Application Support", "Traxer");
export const WORKSPACE_FILE = join(WORKSPACE_DIR, "workspace.json");

/** Host-side source of truth; survives app reinstalls and is shared by all clients. */
export async function readWorkspace(file: string = WORKSPACE_FILE): Promise<WorkspaceState | null> {
	try {
		return parseWorkspace(JSON.parse(await readFile(file, "utf8")));
	} catch {
		return null;
	}
}

export async function writeWorkspace(
	raw: unknown,
	file: string = WORKSPACE_FILE,
): Promise<WorkspaceState> {
	// Normalise BEFORE writing: no arbitrary user paths or fields ever reach disk.
	const state = parseWorkspace(raw);
	await mkdir(join(file, ".."), { recursive: true });
	await writeFile(file, JSON.stringify(state, null, 2), "utf8");
	return state;
}
