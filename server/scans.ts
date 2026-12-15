import { randomUUID } from "node:crypto";
import { Worker } from "node:worker_threads";
import type { LibrarySnapshot, SourceInfo } from "../src/lib/types.ts";

export type ScanEvent =
	| {
			readonly type: "progress";
			readonly scannedDirs: number;
			readonly tracks: number;
			readonly folders: number;
	  }
	| { readonly type: "done"; readonly snapshot: LibrarySnapshot }
	| { readonly type: "scan-error"; readonly message: string };

interface WorkerMessage {
	readonly type: "progress" | "done" | "scan-error";
	readonly scannedDirs?: number;
	readonly tracks?: number;
	readonly folders?: number;
	readonly snapshot?: LibrarySnapshot;
	readonly index?: readonly (readonly [string, string])[];
	readonly message?: string;
}

interface ScanState {
	last: ScanEvent | null;
	handlers: Set<(event: ScanEvent) => void>;
	worker: Worker | null;
}

const scans = new Map<string, ScanState>();

export function startScan(
	root: string,
	source: SourceInfo,
	onDone: (snapshot: LibrarySnapshot, index: ReadonlyMap<string, string>) => void,
): string {
	const id = randomUUID();
	const state: ScanState = { last: null, handlers: new Set(), worker: null };
	scans.set(id, state);
	const worker = new Worker(new URL("./scan-worker.ts", import.meta.url), {
		workerData: { root, source },
	});
	state.worker = worker;
	const publish = (event: ScanEvent): void => {
		state.last = event;
		for (const handler of [...state.handlers]) handler(event);
	};
	worker.on("message", (message: WorkerMessage) => {
		if (message.type === "done" && message.snapshot) {
			onDone(message.snapshot, new Map(message.index ?? []));
			publish({ type: "done", snapshot: message.snapshot });
			void worker.terminate();
			state.worker = null;
		} else if (message.type === "scan-error") {
			publish({ type: "scan-error", message: message.message ?? "Unbekannter Scanfehler" });
			void worker.terminate();
			state.worker = null;
		} else {
			publish({
				type: "progress",
				scannedDirs: message.scannedDirs ?? 0,
				tracks: message.tracks ?? 0,
				folders: message.folders ?? 0,
			});
		}
	});
	worker.on("error", (error: Error) => {
		publish({ type: "scan-error", message: error.message });
	});
	return id;
}

/** Replays the last event so an SSE client can never miss a finished scan. */
export function subscribe(id: string, handler: (event: ScanEvent) => void): () => void {
	const state = scans.get(id);
	if (!state) {
		handler({ type: "scan-error", message: "unbekannter Scan" });
		return () => undefined;
	}
	if (state.last) {
		handler(state.last);
		if (state.last.type !== "progress") return () => undefined;
	}
	state.handlers.add(handler);
	return () => {
		state.handlers.delete(handler);
	};
}

/** Terminate every live scan worker — called on graceful server shutdown. */
export function cancelAllScans(): number {
	let cancelled = 0;
	for (const [id, state] of scans) {
		if (state.worker) {
			void state.worker.terminate();
			state.worker = null;
			cancelled += 1;
		}
		for (const handler of [...state.handlers]) {
			handler({ type: "scan-error", message: "Scan abgebrochen: Server wird beendet" });
		}
		state.handlers.clear();
		scans.delete(id);
	}
	return cancelled;
}
