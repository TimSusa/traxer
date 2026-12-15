import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { BinFolderName, MoveTargetKind, ProviderId } from "../src/lib/enums";
import { isInOsTrash } from "../src/lib/trash";
import { isOsTrashAvailable } from "./trash";
import { applyMove, undoMoves, type MoveContext } from "./move";
import { cleanTempLibrary, makeTempLibrary } from "./test-helpers";
import { walkLibrary } from "./walk";

const roots: string[] = [];
afterEach(async () => {
	for (const root of roots) await cleanTempLibrary(root);
	roots.length = 0;
});

async function context(): Promise<{ ctx: MoveContext; root: string }> {
	const root = await makeTempLibrary();
	roots.push(root);
	const source = { id: "dir:test", name: "Test", path: root, kind: "local" as const };
	const walk = await walkLibrary(root, source);
	return { ctx: { root, source, walk }, root };
}

describe("real filesystem moves", () => {
	it("moves a rejected track to the OS Trash or the marked BIN fallback", async () => {
		const { ctx, root } = await context();
		const track = ctx.walk.tracks.find((item) => item.name === "Intro.wav");
		if (!track) throw new Error("fixture missing");
		const result = await applyMove(ctx, {
			trackIds: [track.id],
			target: { kind: MoveTargetKind.Trash },
		});
		expect(result.receipts).toHaveLength(1);
		const destination = result.receipts[0]?.to ?? "";
		expect(result.receipts[0]?.provider).toBe(ProviderId.Http);
		if (isOsTrashAvailable) {
			expect(path.isAbsolute(destination)).toBe(true);
			expect(isInOsTrash(destination, os.homedir(), "/Volumes")).toBe(true);
			await expect(fs.access(path.join(root, BinFolderName))).rejects.toThrow();
		} else {
			// macOS ships `/usr/bin/trash`; other platforms use the marked BIN folder.
			expect(path.isAbsolute(destination)).toBe(false);
			await fs.access(path.resolve(root, destination));
		}
		await expect(fs.access(path.join(root, "Rock", "Intro.wav"))).rejects.toThrow();
		await undoMoves(ctx, result.receipts);
	});

	it("undoes a reject move and restores the original path", async () => {
		const { ctx, root } = await context();
		const track = ctx.walk.tracks.find((item) => item.name === "Intro.wav");
		if (!track) throw new Error("fixture missing");
		const moved = await applyMove(ctx, {
			trackIds: [track.id],
			target: { kind: MoveTargetKind.Trash },
		});
		await undoMoves(ctx, moved.receipts);
		await fs.access(path.join(root, "Rock", "Intro.wav"));
		expect(ctx.walk.tracks.find((item) => item.id === track.id)?.folderId).toBe("Rock");
	});

	it("creates a real new folder and moves selected tracks into it", async () => {
		const { ctx, root } = await context();
		const tracks = ctx.walk.tracks.slice(0, 2).map((item) => item.id);
		const result = await applyMove(ctx, {
			trackIds: tracks,
			target: {
				kind: MoveTargetKind.CreateFolder,
				parentFolderId: "Rock",
				name: "Favorites",
			},
		});
		expect(result.folder?.name).toBe("Favorites");
		await fs.access(path.join(root, "Rock", "Favorites"));
		expect(result.snapshot.folders.map((folder) => folder.id)).toContain("Rock/Favorites");
	});

	it("moves selected tracks into an existing folder", async () => {
		const { ctx, root } = await context();
		const track = ctx.walk.tracks.find((item) => item.name === "Take.wav");
		if (!track) throw new Error("fixture missing");
		const result = await applyMove(ctx, {
			trackIds: [track.id],
			target: { kind: MoveTargetKind.ExistingFolder, folderId: "Rock" },
		});
		await fs.access(path.join(root, "Rock", "Take.wav"));
		expect(result.snapshot.tracks.find((item) => item.id === track.id)?.folderId).toBe("Rock");
	});

	it("rejects traversal and invalid folder names", async () => {
		const { ctx } = await context();
		await expect(
			applyMove(ctx, {
				trackIds: [ctx.walk.tracks[0]?.id ?? ""],
				target: { kind: MoveTargetKind.ExistingFolder, folderId: "../escape" },
			}),
		).rejects.toThrow();
		await expect(
			applyMove(ctx, {
				trackIds: [ctx.walk.tracks[0]?.id ?? ""],
				target: {
					kind: MoveTargetKind.CreateFolder,
					parentFolderId: "Rock",
					name: "bad/name",
				},
			}),
		).rejects.toThrow();
	});
});
