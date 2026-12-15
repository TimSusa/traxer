import { MoveTargetKind, ProviderId } from "./enums";
import { buildOrganizePlan } from "./organize";
import type {
	AudioSource,
	BrowseResult,
	DiscardFileResult,
	FavoriteStatusResult,
	DurationResult,
	FolderInfo,
	MoveOrigin,
	RestoreFileResult,
	LibrarySnapshot,
	ScanDone,
	ScanProgress,
	ScanTicket,
	MoveReceipt,
	MutationResult,
	OrganizeResult,
	RevealResult,
	RevealTarget,
	SourceNode,
	SourceProvider,
	Track,
	WorkspaceResult,
} from "./types";
import type { WorkspaceState } from "./workspace-state";

export const API_BASE = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${API_BASE}${path}`, init);
	if (!response.ok) {
		const text = await response.text();
		let message = text;
		try {
			message = (JSON.parse(text) as { error?: string }).error ?? text;
		} catch {
			// plain text error
		}
		throw new Error(message);
	}
	return (await response.json()) as T;
}

function post<T>(path: string, body: unknown): Promise<T> {
	return request<T>(path, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

export function createHttpProvider(): SourceProvider {
	const receipts: MoveReceipt[] = [];
	const trashed = new Set<string>();
	const mediaUrl = (track: Track): string => `${API_BASE}/media?id=${encodeURIComponent(track.id)}`;
	return {
		id: ProviderId.Http,
		label: "Host-Dateisystem",
		listSources() {
			return request<SourceNode[]>("/sources");
		},
		browse(folderPath, query, parentId) {
			const params = new URLSearchParams({ path: folderPath, q: query, parentId });
			return request<BrowseResult>(`/browse?${params.toString()}`);
		},
		async selectSource(selection, onProgress) {
			const ticket = await post<ScanTicket>("/sources/select", selection);
			return new Promise<LibrarySnapshot>((resolve, reject) => {
				const stream = new EventSource(`${API_BASE}/scan?id=${encodeURIComponent(ticket.scanId)}`);
				let settled = false;
				const close = (): void => {
					if (settled) return;
					settled = true;
					stream.close();
				};
				stream.addEventListener("progress", (event) => {
					if (settled) return;
					onProgress?.(JSON.parse((event as MessageEvent<string>).data) as ScanProgress);
				});
				stream.addEventListener("done", (event) => {
					if (settled) return;
					const payload = JSON.parse((event as MessageEvent<string>).data) as ScanDone;
					close();
					resolve(payload.snapshot);
				});
				stream.addEventListener("scan-error", (event) => {
					if (settled) return;
					const payload = JSON.parse((event as MessageEvent<string>).data) as {
						message: string;
					};
					close();
					reject(new Error(payload.message));
				});
				stream.onerror = () => {
					if (settled) return;
					close();
					reject(new Error("Scan-Verbindung unterbrochen"));
				};
			});
		},
		loadLibrary() {
			return request<LibrarySnapshot>("/library");
		},
		mediaUrl,
		audioFor(track) {
			const source: AudioSource = { url: mediaUrl(track), label: track.name };
			return source;
		},
		async trashTrack(track) {
			const result = await post<MutationResult>("/move", {
				trackIds: [track.id],
				target: { kind: MoveTargetKind.Trash },
			});
			const receipt = result.receipts[0];
			if (!receipt) throw new Error("Verschieben abgelehnt");
			receipts.push(receipt);
			trashed.add(track.id);
			return result;
		},
		async restore(receipt) {
			const result = await post<MutationResult>("/undo", { receipts: [receipt] });
			trashed.delete(receipt.trackId);
			return result;
		},
		async organize(draft, trackIds) {
			const plan = buildOrganizePlan(draft, trackIds);
			const result = await post<MutationResult>("/move", plan);
			const organizeResult: OrganizeResult = {
				...result,
				movedTrackIds: [...trackIds],
			};
			return organizeResult;
		},
		createFolder(parentFolderId, name, parentPath?): Promise<MutationResult> {
			return post<MutationResult>("/folder", { parentFolderId, name, parentPath });
		},
		discardFile(folderPath: string, name: string): Promise<DiscardFileResult> {
			return post<DiscardFileResult>("/discard-file", { folderPath, name });
		},
		loadWorkspace(): Promise<WorkspaceResult> {
			return request<WorkspaceResult>("/workspace");
		},
		async saveWorkspace(state: WorkspaceState): Promise<void> {
			await post("/workspace", state);
		},
		favoriteStatus(paths: readonly string[]): Promise<FavoriteStatusResult> {
			return post<FavoriteStatusResult>("/favorite-status", { paths });
		},
		restoreFile(origin: MoveOrigin): Promise<RestoreFileResult> {
			return post<RestoreFileResult>("/restore-file", origin);
		},
		folderInfo(folderPath: string): Promise<FolderInfo> {
			return request<FolderInfo>(`/folder-info?path=${encodeURIComponent(folderPath)}`);
		},
		duration(trackId: string): Promise<DurationResult> {
			return request<DurationResult>(`/duration?id=${encodeURIComponent(trackId)}`);
		},
		reveal(target: RevealTarget) {
			return post<RevealResult>("/reveal", target);
		},
		moves() {
			return receipts;
		},
		trashedIds() {
			return [...trashed];
		},
	};
}
