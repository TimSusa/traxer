import { EventLogLimit, type EventKind, type ProviderId } from "./enums";
import type { AppEvent } from "./types";

export function appendEvent(
	log: readonly AppEvent[],
	kind: EventKind,
	detail: string,
	provider: ProviderId,
): readonly AppEvent[] {
	const last = log[log.length - 1];
	const event: AppEvent = { seq: (last?.seq ?? 0) + 1, kind, detail, provider };
	return [...log, event].slice(-EventLogLimit);
}

export function formatEvent(event: AppEvent): string {
	return `#${event.seq} ${event.kind} · ${event.detail} · provider=${event.provider}`;
}
