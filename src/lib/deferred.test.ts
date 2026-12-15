import { describe, expect, it } from "vitest";
import { DeferredStatus, ProviderId, Requirement } from "./enums";
import { ACTIVE_PROVIDER_ID, DEFERRED, missingRequirements } from "./deferred";

describe("deferred decisions", () => {
	it("pins the active provider to the real HTTP provider", () => {
		expect(ACTIVE_PROVIDER_ID).toBe(ProviderId.Http);
	});
	it("keeps only open decisions for the GUI", () => {
		expect(DEFERRED.map((item) => item.id)).toEqual(["OD-5"]);
		expect(DEFERRED[0]?.status).toBe(DeferredStatus.Open);
	});
	it("collects only the open requirements", () => {
		const missing = missingRequirements();
		expect(missing).toContain(Requirement.R17);
		expect(missing).not.toContain(Requirement.R16);
		expect(new Set(missing).size).toBe(missing.length);
	});
});
