import { describe, expect, it } from "vitest";
import { MaxTreeRows, SourceNodeKind } from "./enums";
import { flattenFolders, flattenSources, isBrowsable } from "./source-tree";
import type { FolderNode } from "./types";
import { makeFolder, makeSource } from "../test/fixtures";

const sources = [
	makeSource({
		id: "host",
		name: "Dieser Mac",
		kind: SourceNodeKind.Host,
		path: "/",
		parentId: null,
		depth: 0,
		selectable: false,
		expandable: true,
	}),
	makeSource({
		id: "group-volumes",
		name: "Speicher / Volumes",
		kind: SourceNodeKind.Group,
		path: "/Volumes",
		parentId: "host",
		selectable: false,
	}),
	makeSource({
		id: "group-local",
		name: "Weitere Ordner",
		kind: SourceNodeKind.Group,
		path: "",
		parentId: "host",
		selectable: false,
	}),
	makeSource({ id: "dir:/Volumes/Pioneer", name: "Pioneer", parentId: "group-volumes" }),
	makeSource({
		id: "dir:/demo",
		name: "Demo",
		kind: SourceNodeKind.Local,
		path: "/demo",
		parentId: "group-local",
	}),
];

describe("source tree flattening", () => {
	it("shows static children of groups without browsing", () => {
		const rows = flattenSources(sources, ["host", "group-volumes"], {}).rows;
		expect(rows.map((row) => row.node.id)).toEqual([
			"host",
			"group-volumes",
			"dir:/Volumes/Pioneer",
			"group-local",
		]);
	});
	it("shows lazily loaded children when a volume is expanded", () => {
		const children = {
			"dir:/Volumes/Pioneer": [
				makeSource({
					id: "dir:/Volumes/Pioneer/Contents",
					name: "Contents",
					parentId: "dir:/Volumes/Pioneer",
				}),
			],
		};
		const rows = flattenSources(
			sources,
			["host", "group-volumes", "dir:/Volumes/Pioneer"],
			children,
		).rows;
		expect(rows.map((row) => row.node.name)).toContain("Contents");
		expect(rows.some((row) => row.depth === 3)).toBe(true);
	});
	it("never browses host or group nodes without a real path", () => {
		expect(sources.map(isBrowsable)).toEqual([false, false, false, true, true]);
	});
});

describe("folder tree flattening", () => {
	const folders = [
		makeFolder(),
		makeFolder({ id: "Rock", parentId: "all", name: "Rock", path: "Rock", depth: 1 }),
		makeFolder({ id: "Rock/Live", parentId: "Rock", name: "Live", path: "Rock/Live", depth: 2 }),
		makeFolder({ id: "Jazz", parentId: "all", name: "Jazz", path: "Jazz", depth: 1 }),
	];
	it("shows every folder when nothing is collapsed", () => {
		expect(flattenFolders(folders, []).rows.map((row) => row.node.id)).toEqual([
			"all",
			"Rock",
			"Rock/Live",
			"Jazz",
		]);
	});
	it("hides descendants of a collapsed folder", () => {
		expect(flattenFolders(folders, ["Rock"]).rows.map((row) => row.node.id)).toEqual([
			"all",
			"Rock",
			"Jazz",
		]);
	});
});

describe("tree guards against crashes", () => {
	it("survives a cycle in lazily loaded children", () => {
		const cyclic = {
			"dir:/Volumes/Pioneer": [
				makeSource({
					id: "dir:/Volumes/Pioneer",
					name: "self",
					parentId: "dir:/Volumes/Pioneer",
				}),
			],
		};
		const view = flattenSources(sources, ["host", "group-volumes", "dir:/Volumes/Pioneer"], cyclic);
		expect(view.rows.length).toBeLessThan(MaxTreeRows);
	});
	it("caps source rows and reports how many were hidden", () => {
		const many = Array.from({ length: 600 }, (_, i) =>
			makeSource({ id: `n${i}`, name: `n${i}`, parentId: "host" }),
		);
		const view = flattenSources([...sources, ...many], ["host"], {});
		expect(view.rows.length).toBe(MaxTreeRows);
		expect(view.hidden).toBeGreaterThan(0);
	});
	it("flattens 21k folders without quadratic filtering", () => {
		const many: FolderNode[] = Array.from({ length: 21_285 }, (_, i) =>
			makeFolder({ id: `f${i}`, name: `f${i}`, parentId: "all", path: `f${i}`, depth: 1 }),
		);
		const folders = [makeFolder(), ...many];
		const view = flattenFolders(folders, []);
		expect(view.rows.length).toBe(MaxTreeRows);
		expect(view.hidden).toBeGreaterThan(20_000);
	});
});
