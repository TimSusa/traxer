import { describe, expect, it } from "vitest";
import { Locale } from "./enums";
import {
	EMPTY_WORKSPACE,
	parseWorkspace,
	WORKSPACE_STORAGE_KEY,
	loadWorkspaceState,
	saveWorkspaceState,
} from "./workspace-state";

function fakeStorage(): Storage {
	const data = new Map<string, string>();
	return {
		get length() {
			return data.size;
		},
		clear: () => data.clear(),
		getItem: (key: string) => data.get(key) ?? null,
		key: (index: number) => [...data.keys()][index] ?? null,
		removeItem: (key: string) => data.delete(key),
		setItem: (key: string, value: string) => data.set(key, value),
	} as Storage;
}

describe("workspace persistence", () => {
	it("round-trips the whole workspace including favourites and locale", () => {
		const storage = fakeStorage();
		saveWorkspaceState(
			{
				sourcePath: "/Volumes/Pioneer/tmp",
				targetPath: "/Volumes/Pioneer/Sorted/A",
				targets: ["/Volumes/Pioneer/Sorted/A", "/Volumes/Pioneer/Sorted/B"],
				expandedSources: ["host", "group-local", "dir:/Volumes/Pioneer"],
				expandedTargets: ["/Volumes/Pioneer/Sorted/A"],
				favorites: ["/Volumes/Pioneer/House"],
				locale: Locale.En,
			},
			storage,
		);
		expect(loadWorkspaceState(storage)).toEqual({
			sourcePath: "/Volumes/Pioneer/tmp",
			targetPath: "/Volumes/Pioneer/Sorted/A",
			targets: ["/Volumes/Pioneer/Sorted/A", "/Volumes/Pioneer/Sorted/B"],
			expandedSources: ["host", "group-local", "dir:/Volumes/Pioneer"],
			expandedTargets: ["/Volumes/Pioneer/Sorted/A"],
			favorites: ["/Volumes/Pioneer/House"],
			locale: Locale.En,
		});
	});
	it("starts empty and tolerates corrupt, partial and legacy data", () => {
		const storage = fakeStorage();
		expect(loadWorkspaceState(storage)).toEqual(EMPTY_WORKSPACE);
		storage.setItem(WORKSPACE_STORAGE_KEY, "{broken");
		expect(loadWorkspaceState(storage)).toEqual(EMPTY_WORKSPACE);
		storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify({ sourcePath: "/x" }));
		expect(loadWorkspaceState(storage)).toEqual({
			sourcePath: "/x",
			targetPath: null,
			targets: [],
			expandedSources: ["host"],
			expandedTargets: [],
			favorites: [],
			locale: Locale.De,
		});
		storage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify({ targetPath: "/legacy" }));
		expect(loadWorkspaceState(storage).targets).toEqual(["/legacy"]);
	});
	it("never throws when storage is unavailable", () => {
		expect(loadWorkspaceState(null)).toEqual(EMPTY_WORKSPACE);
		expect(() =>
			saveWorkspaceState(
				{
					sourcePath: "/x",
					targetPath: null,
					targets: [],
					expandedSources: ["host"],
					expandedTargets: [],
					favorites: [],
					locale: Locale.De,
				},
				null,
			),
		).not.toThrow();
	});

	it("parses raw host JSON and rejects junk", () => {
		expect(parseWorkspace(null)).toEqual(EMPTY_WORKSPACE);
		expect(parseWorkspace("not json")).toEqual(EMPTY_WORKSPACE);
		expect(parseWorkspace({ sourcePath: "/x", targets: [1, "/ok", null] })).toMatchObject({
			sourcePath: "/x",
			targets: ["/ok"],
			expandedSources: ["host"],
			locale: Locale.De,
		});
	});
});
