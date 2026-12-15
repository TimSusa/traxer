<script lang="ts">
import { untrack } from "svelte";

let {
	targets,
	trackName,
	onPick,
	onCancel,
}: {
	targets: readonly string[];
	trackName: string;
	onPick: (path: string) => void;
	onCancel: () => void;
} = $props();

let selected = $state(untrack(() => targets[0] ?? ""));

function basename(folderPath: string): string {
	return folderPath.split("/").filter(Boolean).pop() ?? folderPath;
}

function onKeydown(event: KeyboardEvent): void {
	if (event.key === "Escape") onCancel();
}
</script>

<button type="button" class="modal-backdrop" aria-label="Dialog schließen" onclick={onCancel}
></button>
<div
	class="modal"
	role="dialog"
	aria-modal="true"
	aria-labelledby="target-choice-title"
	data-testid="target-choice-dialog"
>
	<div class="panel__head">
		<h2 id="target-choice-title" class="panel__title">Wohin verschieben?</h2>
		<button type="button" class="btn btn--tiny btn--ghost" onclick={onCancel}>✕</button>
	</div>
	<p class="hint">„{trackName}" — es sind mehrere Zielordner vorhanden. Bitte einen auswählen.</p>
	<div class="choice-list" role="radiogroup" aria-label="Zielordner">
		{#each targets as target (target)}
			<label class="choice-item" class:is-selected={selected === target}>
				<input type="radio" name="target" value={target} bind:group={selected} />
				<span class="choice-name">{basename(target)}</span>
				<small>{target}</small>
			</label>
		{/each}
	</div>
	<div class="modal-actions">
		<button type="button" class="btn btn--ghost" onclick={onCancel}>Abbrechen</button>
		<button
			type="button"
			class="btn btn--primary"
			disabled={!selected}
			data-testid="target-choice-submit"
			onclick={() => selected && onPick(selected)}>Hierher verschieben</button
		>
	</div>
</div>

<svelte:window onkeydown={onKeydown} />
