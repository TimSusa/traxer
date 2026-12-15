import { parentPort, workerData } from "node:worker_threads";
import { snapshotFrom, walkLibrary } from "./walk.ts";
import type { SourceInfo } from "../src/lib/types.ts";

const { root, source } = workerData as { root: string; source: SourceInfo };
const THROTTLE_MS = 80;
let lastPost = 0;

async function run(): Promise<void> {
	const result = await walkLibrary(root, source, (progress) => {
		const now = Date.now();
		if (now - lastPost < THROTTLE_MS) return;
		lastPost = now;
		parentPort?.postMessage({ type: "progress", ...progress });
	});
	parentPort?.postMessage({
		type: "done",
		snapshot: snapshotFrom(result, source),
		index: [...result.index],
	});
}

void run().catch((error: unknown) => {
	parentPort?.postMessage({
		type: "scan-error",
		message: error instanceof Error ? error.message : String(error),
	});
});
