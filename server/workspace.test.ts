import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { WORKSPACE_FILE, readWorkspace, writeWorkspace } from "./workspace.ts";

const temps: string[] = [];
afterEach(async () => {
	for (const dir of temps.splice(0)) await rm(dir, { recursive: true, force: true });
});

describe("host workspace store", () => {
	it("lives under Application Support/Traxer and survives a re-install", () => {
		expect(WORKSPACE_FILE).toMatch(/Library\/Application Support\/Traxer\/workspace\.json$/);
	});
	it("round-trips a workspace through a plain JSON file", async () => {
		const dir = await mkdtemp(join(tmpdir(), "traxer-ws-"));
		temps.push(dir);
		const file = join(dir, "workspace.json");
		expect(await readWorkspace(file)).toBeNull();
		const saved = await writeWorkspace(
			{
				sourcePath: "/Volumes/Pioneer/tmp",
				targets: ["/Volumes/Pioneer/Set"],
				favorites: ["/Volumes/Pioneer/House"],
				locale: "en",
			},
			file,
		);
		expect(saved.sourcePath).toBe("/Volumes/Pioneer/tmp");
		expect(await readWorkspace(file)).toEqual(saved);
	});
	it("never writes junk to disk", async () => {
		const dir = await mkdtemp(join(tmpdir(), "traxer-ws-"));
		temps.push(dir);
		const file = join(dir, "workspace.json");
		const saved = await writeWorkspace("garbage", file);
		expect(saved.sourcePath).toBeNull();
	});
});
