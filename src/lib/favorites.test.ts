import { describe, expect, it } from "vitest";
import { isFavorite, toggleFavorite } from "./favorites";

describe("favorites", () => {
	it("adds and removes a source folder", () => {
		const added = toggleFavorite([], "/Volumes/Pioneer/House");
		expect(isFavorite(added, "/Volumes/Pioneer/House")).toBe(true);
		const removed = toggleFavorite(added, "/Volumes/Pioneer/House");
		expect(isFavorite(removed, "/Volumes/Pioneer/House")).toBe(false);
		expect(removed).toEqual([]);
	});
	it("keeps other favorites and never duplicates", () => {
		const initial = ["/a", "/b"];
		expect(toggleFavorite(initial, "/a")).toEqual(["/b"]);
		expect(toggleFavorite(initial, "/a")).not.toContain("/a");
		expect(toggleFavorite(initial, "/c")).toEqual(["/a", "/b", "/c"]);
	});
});
