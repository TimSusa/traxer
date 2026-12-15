import { DeferredStatus, ProviderId, Requirement } from "./enums";
import type { DeferredItem } from "./types";

export const ACTIVE_PROVIDER_ID = ProviderId.Http;

/** Only open decisions are shown in the GUI; resolved ones live in STRATEGY.md. */

export const DEFERRED: readonly DeferredItem[] = [
	{
		id: "OD-5",
		question:
			"OFFEN — Test auf dem physischen iPad über LAN und Safari-Codec-Abdeckung (OGG/FLAC).",
		missing: [Requirement.R01, Requirement.R17, Requirement.R18],
		status: DeferredStatus.Open,
	},
];

export function missingRequirements(): readonly Requirement[] {
	return [
		...new Set(
			DEFERRED.filter((item) => item.status === DeferredStatus.Open).flatMap(
				(item) => item.missing,
			),
		),
	];
}
