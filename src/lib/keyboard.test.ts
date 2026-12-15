import { describe, expect, it } from "vitest";
import { KeyboardAction, keyboardAction } from "./keyboard";

describe("keyboard mapping", () => {
	it("moves the track cursor with up/down", () => {
		expect(keyboardAction("ArrowUp", false, false)).toBe(KeyboardAction.TrackUp);
		expect(keyboardAction("ArrowDown", false, false)).toBe(KeyboardAction.TrackDown);
	});
	it("moves the source tree focus with shift + up/down", () => {
		expect(keyboardAction("ArrowUp", true, false)).toBe(KeyboardAction.SourceUp);
		expect(keyboardAction("ArrowDown", true, false)).toBe(KeyboardAction.SourceDown);
	});
	it("deletes with Delete/Backspace and toggles playback with Space", () => {
		expect(keyboardAction("Delete", false, false)).toBe(KeyboardAction.DeleteTrack);
		expect(keyboardAction("Backspace", false, false)).toBe(KeyboardAction.DeleteTrack);
		expect(keyboardAction(" ", false, false)).toBe(KeyboardAction.TogglePlay);
		expect(keyboardAction("Spacebar", false, false)).toBe(KeyboardAction.TogglePlay);
	});
	it("undoes with Cmd/Ctrl+Z", () => {
		expect(keyboardAction("z", false, false, true)).toBe(KeyboardAction.Undo);
		expect(keyboardAction("Z", false, false, true)).toBe(KeyboardAction.Undo);
		expect(keyboardAction("z", false, false, false)).toBe(KeyboardAction.None);
	});
	it("activates the focused source with Enter", () => {
		expect(keyboardAction("Enter", false, false)).toBe(KeyboardAction.ActivateSource);
	});
	it("never fires inside form elements or on unknown keys", () => {
		expect(keyboardAction("Delete", false, true)).toBe(KeyboardAction.None);
		expect(keyboardAction(" ", true, false)).toBe(KeyboardAction.TogglePlay);
		expect(keyboardAction("x", false, false)).toBe(KeyboardAction.None);
	});
});
