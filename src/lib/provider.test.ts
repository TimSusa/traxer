import { afterEach, describe, expect, it, vi } from "vitest";
import { MoveTargetKind, OrganizeMode, ProviderId } from "./enums";
import { API_BASE, createHttpProvider } from "./provider";
import { makeTrack } from "../test/fixtures";

function stub(body: unknown, pathOf: (url: string, init?: RequestInit) => unknown = () => body) {
	const calls: { url: string; init: RequestInit | null }[] = [];
	const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
		calls.push({ url, init: init ?? null });
		return {
			ok: true,
			status: 200,
			json: async () => pathOf(url, init),
			text: async () => "",
		};
	});
	vi.stubGlobal("fetch", fetchMock);
	return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("http provider", () => {
	it("lists sources and browses real subfolders", async () => {
		const calls = stub([{ id: "dir:/Volumes/Pioneer", name: "Pioneer", selectable: true }]);
		const provider = createHttpProvider();
		expect(await provider.listSources()).toHaveLength(1);
		await provider.browse("/Volumes/Pioneer", "House", "dir:/Volumes/Pioneer");
		expect(calls[0]?.url).toBe(`${API_BASE}/sources`);
		expect(calls[1]?.url).toContain("q=House");
		expect(calls[1]?.url).toContain("parentId=dir%3A%2FVolumes%2FPioneer");
	});

	it("selects a source by id and returns the library snapshot", async () => {
		const snapshotBody = { source: { id: "x" }, folders: [], tracks: [] };
		class FakeEventSource {
			private listeners = new Map<string, ((event: { data: string }) => void)[]>();
			onerror: (() => void) | null = null;
			constructor(public url: string) {
				queueMicrotask(() => {
					const progress = { data: JSON.stringify({ scannedDirs: 128, tracks: 342, folders: 96 }) };
					for (const fn of this.listeners.get("progress") ?? []) fn(progress);
					const done = { data: JSON.stringify({ snapshot: snapshotBody }) };
					for (const fn of this.listeners.get("done") ?? []) fn(done);
				});
			}
			addEventListener(type: string, fn: (event: { data: string }) => void): void {
				const bucket = this.listeners.get(type) ?? [];
				bucket.push(fn);
				this.listeners.set(type, bucket);
			}
			close(): void {}
		}
		vi.stubGlobal("EventSource", FakeEventSource);
		const calls = stub(snapshotBody, (url) =>
			url.includes("/sources/select") ? { scanId: "s1", status: "scanning" } : snapshotBody,
		);
		const progress: number[] = [];
		const provider = createHttpProvider();
		const snapshot = await provider.selectSource({ id: "dir:/Volumes/Pioneer/Contents" }, (p) =>
			progress.push(p.scannedDirs),
		);
		expect(snapshot.source?.id).toBe("x");
		expect(calls[0]?.url).toBe(`${API_BASE}/sources/select`);
		expect(JSON.parse(String(calls[0]?.init?.body ?? "{}"))).toEqual({
			id: "dir:/Volumes/Pioneer/Contents",
		});
		expect(progress).toEqual([128]);
	});

	it("builds a same-origin media url from the inode id", () => {
		stub({});
		const provider = createHttpProvider();
		expect(provider.mediaUrl(makeTrack({ id: "ino-42" }))).toBe(`${API_BASE}/media?id=ino-42`);
		expect(provider.id).toBe(ProviderId.Http);
	});

	it("moves a rejected track to the OS Trash", async () => {
		const calls = stub({
			receipts: [
				{
					trackId: "ino-1",
					from: "Rock/A.mp3",
					to: "/Users/tim/.Trash/A.mp3",
					provider: ProviderId.Http,
				},
			],
			folder: null,
			snapshot: { source: null, folders: [], tracks: [] },
		});
		const provider = createHttpProvider();
		const result = await provider.trashTrack(makeTrack({ id: "ino-1" }));
		expect(result.receipts[0]?.to).toContain("/.Trash/");
		const body = JSON.parse(String(calls[0]?.init?.body ?? "{}"));
		expect(body.target.kind).toBe(MoveTargetKind.Trash);
		expect(body.trackIds).toEqual(["ino-1"]);
	});

	it("posts a real create-folder or existing-folder target", async () => {
		stub({
			receipts: [],
			folder: { id: "Favorites", name: "Favorites" },
			snapshot: { source: null, folders: [], tracks: [] },
		});
		const provider = createHttpProvider();
		const create = await provider.organize(
			{
				mode: OrganizeMode.CreateFolder,
				target: {
					kind: MoveTargetKind.CreateFolder,
					parentFolderId: "Rock",
					name: "Favorites",
				},
			},
			["a", "b"],
		);
		expect(create.folder?.name).toBe("Favorites");
		await provider.organize(
			{
				mode: OrganizeMode.MoveToExisting,
				target: { kind: MoveTargetKind.ExistingFolder, folderId: "Jazz" },
			},
			["a"],
		);
	});

	it("surfaces backend errors instead of silently faking success", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => ({
				ok: false,
				status: 403,
				text: async () => '{"error":"Keine Schreibrechte"}',
			})),
		);
		const provider = createHttpProvider();
		await expect(provider.listSources()).rejects.toThrow("Keine Schreibrechte");
	});
});
