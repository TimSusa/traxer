import { describe, expect, it } from "vitest";
import { FolderId } from "./enums";
import { resolveTargetChoice, sourcePathFromId, targetFolders } from "./target-folders";
import { makeFolder } from "../test/fixtures";

describe("target folders", () => {
	it("decides whether + keeps, moves automatically or asks", () => {
		expect(resolveTargetChoice([])).toEqual({ kind: "keep" });
		expect(resolveTargetChoice(["/Volumes/Pioneer/Sorted"])).toEqual({
			kind: "auto",
			path: "/Volumes/Pioneer/Sorted",
		});
		expect(resolveTargetChoice(["/a", "/b"])).toEqual({ kind: "ask" });
	});
	it("lists real folders except the virtual root, sorted by name", () => {
		const folders = [
			makeFolder(),
			makeFolder({ id: "Techno", name: "Techno", path: "Techno", depth: 1 }),
			makeFolder({ id: "Ambient", name: "Ambient", path: "Ambient", depth: 1 }),
			makeFolder({ id: "Rock/Live", name: "Live", path: "Rock/Live", depth: 2 }),
		];
		expect(targetFolders(folders).map((folder) => folder.id)).toEqual([
			"Ambient",
			"Rock/Live",
			"Techno",
		]);
		expect(targetFolders(folders).some((folder) => folder.id === FolderId.All)).toBe(false);
	});
	it("returns an empty list when only the root exists", () => {
		expect(targetFolders([makeFolder()])).toEqual([]);
	});
	it("extracts an absolute path from a source-tree node id", () => {
		expect(sourcePathFromId("dir:/Volumes/Pioneer/Contents")).toBe("/Volumes/Pioneer/Contents");
		expect(sourcePathFromId("host")).toBeNull();
	});
});
