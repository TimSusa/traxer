import { describe, expect, it } from "vitest";
import { Locale } from "./enums";
import { translate } from "./i18n";

describe("i18n", () => {
	it("returns German and English labels and falls back to German", () => {
		expect(translate(Locale.De, "sources")).toBe("Datenquellen");
		expect(translate(Locale.En, "sources")).toBe("Sources");
		expect(translate(Locale.En, "favourites")).toBe("FAVOURITES");
	});
	it("never leaks a raw key", () => {
		expect(translate(Locale.En, "noSource")).not.toBe("noSource");
	});
});
