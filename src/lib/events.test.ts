import { describe, expect, it } from "vitest";
import { EventKind, EventLogLimit, ProviderId } from "./enums";
import { appendEvent, formatEvent } from "./events";

describe("event log", () => {
	it("appends events with an increasing sequence and the provider id", () => {
		const first = appendEvent([], EventKind.SourceConnected, "Volume/Audio", ProviderId.Http);
		const second = appendEvent(first, EventKind.SwipeLeft, "Track 01", ProviderId.Http);
		expect(first[0]?.seq).toBe(1);
		expect(second[1]?.seq).toBe(2);
		expect(second[1]?.provider).toBe(ProviderId.Http);
	});
	it("formats both the event and its provider", () => {
		const log = appendEvent([], EventKind.Trashed, "/Users/tim/.Trash/Track.mp3", ProviderId.Http);
		const event = log[0];
		if (!event) throw new Error("expected an event");
		const text = formatEvent(event);
		expect(text).toContain(EventKind.Trashed);
		expect(text).toContain(`provider=${ProviderId.Http}`);
		expect(text).toContain("/.Trash/Track.mp3");
	});
	it("caps the log at the configured limit", () => {
		let log = appendEvent([], EventKind.SourceConnected, "start", ProviderId.Http);
		for (let index = 0; index < EventLogLimit + 5; index += 1) {
			log = appendEvent(log, EventKind.SwipeRight, `t${index}`, ProviderId.Http);
		}
		expect(log).toHaveLength(EventLogLimit);
		expect(log[log.length - 1]?.seq).toBe(EventLogLimit + 6);
	});
});
