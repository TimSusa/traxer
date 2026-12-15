import { describe, expect, it } from "vitest";
import { FolderId, MoveTargetKind, OrganizeMode, Requirement } from "./enums";
import { buildOrganizePlan, childrenIn, descendantsIn, folderIn } from "./organize";
import { makeFolder } from "../test/fixtures";

const nodes = [
	makeFolder(),
	makeFolder({ id: "Rock", parentId: FolderId.All, path: "Rock", name: "Rock", depth: 1 }),
	makeFolder({ id: "Rock/Live", parentId: "Rock", path: "Rock/Live", name: "Live", depth: 2 }),
];

describe("organize", () => {
	it("finds nodes and descendants in an arbitrary real tree", () => {
		expect(folderIn(nodes, "Rock/Live")?.parentId).toBe("Rock");
		expect(folderIn(nodes, "nope")).toBeNull();
		expect(childrenIn(nodes, "Rock").map((node) => node.id)).toEqual(["Rock/Live"]);
		expect(descendantsIn(nodes, FolderId.All)).toEqual(["Rock", "Rock/Live"]);
	});
	it("builds a move plan from a draft and selected ids", () => {
		const plan = buildOrganizePlan(
			{
				mode: OrganizeMode.CreateFolder,
				target: {
					kind: MoveTargetKind.CreateFolder,
					parentFolderId: "Rock",
					name: "Favorites",
				},
			},
			["a", "b"],
		);
		expect(plan.target.kind).toBe(MoveTargetKind.CreateFolder);
		expect(plan.trackIds).toEqual(["a", "b"]);
	});
	it("records the resolved decisions as requirement ids", () => {
		expect(Requirement.R16).toBe("R-16");
		expect(Requirement.R19).toBe("R-19");
	});
});
