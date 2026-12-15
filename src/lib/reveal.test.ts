import { describe, expect, it } from "vitest";
import { revealArgs, revealInvocation, resolveReveal } from "./reveal";

const roots = ["/Volumes/Pioneer", "/Users/tim/demo-library"];
const index = new Map([["ino-1", "/Volumes/Pioneer/House/A.mp3"]]);

describe("reveal in finder", () => {
	it("resolves a track id to its absolute file path", () => {
		expect(resolveReveal({ kind: "track", trackId: "ino-1" }, roots, index)).toEqual({
			absolute: "/Volumes/Pioneer/House/A.mp3",
			kind: "file",
		});
	});
	it("resolves a folder from any mounted source root", () => {
		expect(
			resolveReveal({ kind: "folder", path: "/Volumes/Pioneer/Contents" }, roots, index),
		).toEqual({
			absolute: "/Volumes/Pioneer/Contents",
			kind: "folder",
		});
	});
	it("rejects paths outside the data sources and unknown tracks", () => {
		expect(() => resolveReveal({ kind: "folder", path: "/etc" }, roots, index)).toThrow();
		expect(() => resolveReveal({ kind: "track", trackId: "missing" }, roots, index)).toThrow();
	});
	it("uses open -R for files and plain open for folders", () => {
		expect(revealArgs({ absolute: "/a/b.mp3", kind: "file" })).toEqual(["-R", "/a/b.mp3"]);
		expect(revealArgs({ absolute: "/a/b", kind: "folder" })).toEqual(["/a/b"]);
	});
	it("uses the platform's file manager command", () => {
		const resolution = { absolute: "/music/a.mp3", kind: "file" as const };
		expect(revealInvocation(resolution, "darwin")).toEqual({
			command: "open",
			args: ["-R", "/music/a.mp3"],
		});
		expect(revealInvocation(resolution, "win32").command).toBe("explorer");
		expect(revealInvocation(resolution, "linux").command).toBe("xdg-open");
	});
});
