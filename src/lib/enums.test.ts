import { describe, expect, it } from "vitest";
import {
	BinFolderName,
	Decision,
	MaxDecodeBytes,
	ProviderId,
	Requirement,
	SwipeDirection,
	decisionForDirection,
} from "./enums";

describe("enums", () => {
	it("maps left to reject and right to keep", () => {
		expect(decisionForDirection(SwipeDirection.Left)).toBe(Decision.Reject);
		expect(decisionForDirection(SwipeDirection.Right)).toBe(Decision.Keep);
	});
	it("lists all 19 requirements and the real provider", () => {
		expect(Object.keys(Requirement)).toHaveLength(73);
		expect(Requirement.R19).toBe("R-19");
		expect(Requirement.R21).toBe("R-21");
		expect(Requirement.R26).toBe("R-26");
		expect(Requirement.R30).toBe("R-30");
		expect(Requirement.R33).toBe("R-33");
		expect(Requirement.R36).toBe("R-36");
		expect(Requirement.R37).toBe("R-37");
		expect(Requirement.R39).toBe("R-39");
		expect(Requirement.R42).toBe("R-42");
		expect(Requirement.R45).toBe("R-45");
		expect(Requirement.R48).toBe("R-48");
		expect(Requirement.R50).toBe("R-50");
		expect(Requirement.R51).toBe("R-51");
		expect(Requirement.R52).toBe("R-52");
		expect(Requirement.R53).toBe("R-53");
		expect(Requirement.R56).toBe("R-56");
		expect(Requirement.R57).toBe("R-57");
		expect(Requirement.R59).toBe("R-59");
		expect(Requirement.R63).toBe("R-63");
		expect(Requirement.R65).toBe("R-65");
		expect(Requirement.R66).toBe("R-66");
		expect(Requirement.R67).toBe("R-67");
		expect(Requirement.R68).toBe("R-68");
		expect(Requirement.R69).toBe("R-69");
		expect(Requirement.R70).toBe("R-70");
		expect(Requirement.R71).toBe("R-71");
		expect(Requirement.R72).toBe("R-72");
		expect(Requirement.R73).toBe("R-73");
		expect(ProviderId.Http).toBe("http");
	});
	it("keeps tuning constants", () => {
		expect(BinFolderName).toBe("BIN");
	});
	it("admits WAV files above 200 MB up to the browser's hard ArrayBuffer limit", () => {
		expect(MaxDecodeBytes).toBeGreaterThanOrEqual(220 * 1024 * 1024);
		expect(MaxDecodeBytes).toBe(2 * 1024 * 1024 * 1024 - 1);
	});
});
