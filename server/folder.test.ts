import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SourceNodeKind } from "../src/lib/enums.ts";
import type { SourceInfo } from "../src/lib/types.ts";
import { createFolder, type MoveContext } from "./move.ts";
import { walkLibrary } from "./walk.ts";

describe("createFolder", () => {
	it("creates a real nested destination folder without moving any track", async () => {
		const root = await fs.mkdtemp(path.join(os.tmpdir(), "traxer-folder-"));
		try {
			const source: SourceInfo = {
				id: "dir:test",
				name: "test",
				path: root,
				kind: SourceNodeKind.Local,
			};
			await fs.mkdir(path.join(root, "Jazz"));
			const ctx: MoveContext = { root, source, walk: await walkLibrary(root, source) };
			const result = await createFolder(ctx, "Jazz", "Meine Favorites");
			expect(result.folder?.id).toBe("Jazz/Meine Favorites");
			expect(result.receipts).toEqual([]);
			expect((await fs.stat(path.join(root, "Jazz", "Meine Favorites"))).isDirectory()).toBe(true);
			expect(result.snapshot.folders.some((folder) => folder.id === "Jazz/Meine Favorites")).toBe(
				true,
			);
		} finally {
			await fs.rm(root, { recursive: true, force: true });
		}
	});

	it("creates a subfolder inside an absolute, source-independent parent", async () => {
		const parent = await fs.mkdtemp(path.join(os.homedir(), ".traxer-folder-test-"));
		try {
			const source: SourceInfo = {
				id: "dir:test",
				name: "test",
				path: parent,
				kind: SourceNodeKind.Local,
			};
			const ctx: MoveContext = { root: parent, source, walk: await walkLibrary(parent, source) };
			const result = await createFolder(ctx, ".", "Favorites", parent);
			expect(result.folder?.path).toBe(path.join(parent, "Favorites"));
			expect((await fs.stat(path.join(parent, "Favorites"))).isDirectory()).toBe(true);
		} finally {
			await fs.rm(parent, { recursive: true, force: true });
		}
	});
});
