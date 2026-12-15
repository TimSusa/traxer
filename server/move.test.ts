import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import { BinFolderName, MoveTargetKind, ProviderId } from "../src/lib/enums";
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
	it("moves a rejected track into a real BIN directory and keeps its id", async () => {
		const { ctx, root } = await context();
		const track = ctx.walk.tracks.find((item) => item.name === "Intro.wav");
		if (!track) throw new Error("fixture missing");
		const result = await applyMove(ctx, {
			trackIds: [track.id],
			target: { kind: MoveTargetKind.Bin },
		});
		expect(result.receipts).toHaveLength(1);
		expect(result.receipts[0]?.to).toContain(BinFolderName);
		expect(result.receipts[0]?.provider).toBe(ProviderId.Http);
		await fs.access(path.join(root, BinFolderName, "Intro.wav"));
		const after = ctx.walk.tracks.find((item) => item.id === track.id);
		expect(after?.folderId).toBe(BinFolderName);
	});

	it("undoes a move and restores the original path", async () => {
		const { ctx, root } = await context();
		const track = ctx.walk.tracks.find((item) => item.name === "Intro.wav");
		if (!track) throw new Error("fixture missing");
		const moved = await applyMove(ctx, {
			trackIds: [track.id],
			target: { kind: MoveTargetKind.Bin },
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
