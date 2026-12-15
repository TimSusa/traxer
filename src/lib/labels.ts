import { Decision, SourceNodeKind, SwipeDirection, TrackStatus } from "./enums";

export const SourceNodeKindLabel: Record<SourceNodeKind, string> = {
	[SourceNodeKind.Host]: "Dieser Mac",
	[SourceNodeKind.Group]: "Gruppe",
	[SourceNodeKind.Volume]: "Festplatte",
	[SourceNodeKind.Network]: "Netzwerk",
	[SourceNodeKind.Local]: "Ordner",
};

export const StatusLabel: Record<TrackStatus, string> = {
	[TrackStatus.Unheard]: "Nicht gehört",
	[TrackStatus.Heard]: "Gehört",
	[TrackStatus.HeardPositive]: "Gehört · positiv",
	[TrackStatus.HeardNegative]: "Gehört · Papierkorb",
};

export const DecisionLabel: Record<Decision, string> = {
	[Decision.Keep]: "Behalten",
	[Decision.Reject]: "Abgelehnt",
};

export const SwipeLabel: Record<SwipeDirection, string> = {
	[SwipeDirection.Left]: "Nach links → Papierkorb",
	[SwipeDirection.Right]: "Nach rechts → behalten",
};
