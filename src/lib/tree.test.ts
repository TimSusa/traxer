import { describe, expect, it } from "vitest";
import { FolderId } from "./enums";
import { tracksInFolder } from "./tree";
import { makeFolder, makeTrack } from "../test/fixtures";

const nodes = [
	makeFolder(),
	makeFolder({ id: "Rock", parentId: FolderId.All, name: "Rock", path: "Rock", depth: 1 }),
	makeFolder({ id: "Rock/Live", parentId: "Rock", name: "Live", path: "Rock/Live", depth: 2 }),
	makeFolder({ id: "Jazz", parentId: FolderId.All, name: "Jazz", path: "Jazz", depth: 1 }),
];

const tracks = [
	makeTrack({ id: "a", folderId: "Rock" }),
	makeTrack({ id: "b", folderId: "Rock/Live" }),
	makeTrack({ id: "c", folderId: "Jazz" }),
	makeTrack({ id: "d", folderId: FolderId.All }),
];

describe("real folder tree", () => {
	it("returns every track for the root", () => {
		expect(tracksInFolder(tracks, FolderId.All, nodes)).toHaveLength(4);
	});
	it("includes descendants of a parent folder", () => {
		expect(tracksInFolder(tracks, "Rock", nodes).map((track) => track.id)).toEqual(["a", "b"]);
	});
	it("returns only direct tracks for a leaf folder", () => {
		expect(tracksInFolder(tracks, "Jazz", nodes).map((track) => track.id)).toEqual(["c"]);
	});
	it("returns nothing for an unknown folder", () => {
		expect(tracksInFolder(tracks, "missing", nodes)).toEqual([]);
	});
});
