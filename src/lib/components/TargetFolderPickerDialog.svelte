<script lang="ts">
import { untrack } from "svelte";
import { sourcePathFromId } from "../target-folders";
import type { SourceNode } from "../types";
import SourceTree from "./SourceTree.svelte";

let {
	sources,
	activePath,
	onBrowse,
	onSearch,
	onError,
	onPick,
	onCreate,
	onCancel,
}: {
	sources: readonly SourceNode[];
	activePath: string | null;
	onBrowse: (node: SourceNode) => Promise<readonly SourceNode[]>;
	onSearch: (node: SourceNode, query: string) => Promise<readonly SourceNode[]>;
	onError: (message: string) => void;
	onPick: (path: string) => void;
	/** No second dialog: create a subfolder directly inside the selected folder. */
	onCreate: (parentPath: string, name: string) => void;
	onCancel: () => void;
} = $props();

let selectedPath: string | null = $state(untrack(() => activePath));
let newName = $state("");

function select(selection: { id: string } | { path: string }): void {
	const path = "id" in selection ? sourcePathFromId(selection.id) : selection.path;
	if (path) selectedPath = path;
}

function submit(event: SubmitEvent): void {
	event.preventDefault();
	if (!selectedPath || !newName.trim()) return;
	onCreate(selectedPath, newName.trim());
	newName = "";
}

function onKeydown(event: KeyboardEvent): void {
	if (event.key === "Escape") onCancel();
}
</script>

<button type="button" class="modal-backdrop" aria-label="Dialog schließen" onclick={onCancel}
></button>
<div
	class="modal modal--wide"
	role="dialog"
	aria-modal="true"
	aria-labelledby="target-picker-title"
	data-testid="target-picker-dialog"
>
	<div class="panel__head">
		<h2 id="target-picker-title" class="panel__title">Zielordner auswählen</h2>
		<button type="button" class="btn btn--tiny btn--ghost" onclick={onCancel}>✕</button>
	</div>
	<p class="hint">
		Startpunkt: Dieser Mac / Persönlicher Ordner. Ordner antippen und mit „Als Ziel übernehmen"
		bestätigen — oder unten direkt einen Unterordner im ausgewählten Ordner anlegen.
	</p>
	<div class="picker-tree-wrap">
		<SourceTree
			nodes={sources}
			activeId={null}
			testId="target-tree"
			searchable={true}
			initialExpanded={["host", "group-local"]}
			{onBrowse}
			{onSearch}
			onSelect={select}
			{onError}
		/>
	</div>
	<p class="tooltip-line" data-testid="target-picked">{selectedPath ?? "Noch kein Ordner gewählt"}</p>
	<form class="inline-create" onsubmit={submit}>
		<label class="label" for="target-new-name">
			Neuen Unterordner erstellen <small>(im ausgewählten Ordner · Enter bestätigt)</small>
		</label>
		<div class="inline-create__row">
			<input
				id="target-new-name"
				class="input"
				type="text"
				bind:value={newName}
				disabled={!selectedPath}
				data-testid="target-new-name"
				placeholder="z. B. Favorites"
			/>
			<button
				type="submit"
				class="btn btn--primary"
				disabled={!selectedPath || !newName.trim()}
				data-testid="target-new-submit">Anlegen</button
			>
		</div>
	</form>
	<div class="modal-actions">
		<button type="button" class="btn btn--ghost" onclick={onCancel}>Abbrechen</button>
		<button
			type="button"
			class="btn btn--primary"
			disabled={!selectedPath}
			data-testid="target-pick-submit"
			onclick={() => selectedPath && onPick(selectedPath)}>Als Ziel übernehmen</button
		>
	</div>
</div>

<svelte:window onkeydown={onKeydown} />
