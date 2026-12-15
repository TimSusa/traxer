import { afterAll, beforeAll, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DEMO_ROOT } from "./config";
import { browseFolders, listSources, parseMountOutput, resolveSource } from "./mounts";

describe("host mount enumeration", () => {
	let createdDemo = false;

	beforeAll(async () => {
		try {
			await fs.access(DEMO_ROOT);
			return; // a real demo library is present locally — do not touch it
		} catch {
			createdDemo = true;
		}
		for (const genre of ["Ambient", "Rock", "Jazz"]) {
			await fs.mkdir(path.join(DEMO_ROOT, genre), { recursive: true });
			await fs.writeFile(path.join(DEMO_ROOT, genre, "sample.mp3"), "x");
		}
	});

	afterAll(async () => {
		if (createdDemo) await fs.rm(DEMO_ROOT, { recursive: true, force: true });
	});

	it("parses the macOS mount table into fs types", () => {
		const records = parseMountOutput(
			"/dev/disk4s1 on /Volumes/Pioneer (exfat, local, noowners)\n" +
				"//user@server/Music on /Volumes/Music (smbfs, nodev)\n" +
				"/dev/disk3s5 on /Volumes/Recovery (apfs, local, nobrowse)\n",
		);
		expect(records.map((record) => record.path)).toEqual([
			"/Volumes/Pioneer",
			"/Volumes/Music",
			"/Volumes/Recovery",
		]);
		expect(records[0]?.fsType).toBe("exfat");
		expect(records[1]?.fsType).toBe("smbfs");
	});

	it("offers real volumes, network shares and the demo library as selectable sources", async () => {
		const sources = await listSources();
		expect(sources.find((node) => node.id === "host")?.kind).toBe("host");
		expect(sources.filter((node) => node.selectable).length).toBeGreaterThan(1);
		const demo = sources.find((node) => node.path === DEMO_ROOT);
		expect(demo?.selectable).toBe(true);
		expect(demo?.expandable).toBe(true);
	});

	it("lazy-browses real subfolders with a name filter", async () => {
		const result = await browseFolders(DEMO_ROOT, "Rock", "dir:test");
		expect(result.total).toBeGreaterThan(0);
		expect(result.nodes.every((node) => node.name.toLowerCase().includes("rock"))).toBe(true);
		expect(result.nodes[0]?.selectable).toBe(true);
	});

	it("resolves a subfolder by its tree id without typing a path", async () => {
		const subfolder = path.join(DEMO_ROOT, "Rock");
		const info = await resolveSource({ id: `dir:${subfolder}` });
		expect(info.path).toBe(subfolder);
		expect(info.name).toBe("Rock");
	});

	it("rejects paths outside the selectable roots and the home directory as a file", async () => {
		await expect(resolveSource({ path: "/etc" })).rejects.toThrow();
		await expect(resolveSource({ path: `${os.homedir()}/..` })).rejects.toThrow();
		await fs.access(DEMO_ROOT);
	});
});
