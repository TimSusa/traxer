export const KeyboardAction = {
	None: "none",
	TrackUp: "track-up",
	TrackDown: "track-down",
	SourceUp: "source-up",
	SourceDown: "source-down",
	DeleteTrack: "delete-track",
	TogglePlay: "toggle-play",
	ActivateSource: "activate-source",
	Undo: "undo",
} as const;
export type KeyboardAction = (typeof KeyboardAction)[keyof typeof KeyboardAction];

const Keys = {
	Up: "ArrowUp",
	Down: "ArrowDown",
	Delete: "Delete",
	Backspace: "Backspace",
	Space: " ",
	Spacebar: "Spacebar",
	Enter: "Enter",
	UndoKey: "z",
} as const;

export function keyboardAction(
	key: string,
	shift: boolean,
	inForm: boolean,
	cmdOrCtrl = false,
): KeyboardAction {
	if (inForm) return KeyboardAction.None;
	if (cmdOrCtrl && key.toLowerCase() === Keys.UndoKey) return KeyboardAction.Undo;
	if (key === Keys.Up) return shift ? KeyboardAction.SourceUp : KeyboardAction.TrackUp;
	if (key === Keys.Down) return shift ? KeyboardAction.SourceDown : KeyboardAction.TrackDown;
	if (key === Keys.Delete || key === Keys.Backspace) return KeyboardAction.DeleteTrack;
	if (key === Keys.Space || key === Keys.Spacebar) return KeyboardAction.TogglePlay;
	if (key === Keys.Enter) return KeyboardAction.ActivateSource;
	return KeyboardAction.None;
}
