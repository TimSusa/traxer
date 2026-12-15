<script lang="ts">
import SourceTree from "./SourceTree.svelte";
import type { SourceNode } from "../types";

let {
	open,
	sources,
	activeSourceId,
	missingText,
	errorText,
	onBrowse,
	onSearch,
	onSelect,
	onCancel,
	onError,
}: {
	open: boolean;
	sources: readonly SourceNode[];
	activeSourceId: string | null;
	missingText: string;
	errorText: string;
	onBrowse: (node: SourceNode) => Promise<readonly SourceNode[]>;
	onSearch: (node: SourceNode, query: string) => Promise<readonly SourceNode[]>;
	onSelect: (selection: { id: string } | { path: string }) => void;
	onCancel: () => void;
	onError: (message: string) => void;
} = $props();

let manualPath = $state("");

function pickManual(): void {
	if (manualPath.trim()) onSelect({ path: manualPath.trim() });
}

function onKeydown(event: KeyboardEvent): void {
	if (event.key === "Escape") onCancel();
}
</script>

{#if open}
	<button type="button" class="modal-backdrop" aria-label="Dialog schließen" onclick={onCancel}
	></button>
	<div class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="picker-title">
		<div class="panel__head">
			<h2 id="picker-title" class="panel__title">Datenquelle auswählen</h2>
			<button type="button" class="btn btn--tiny btn--ghost" onclick={onCancel}>✕</button>
		</div>
		<p class="hint">
			Laufwerk oder Freigabe aufklappen und den Ordner mit den Musikdateien antippen — kein Pfad
			eintippen nötig.
		</p>
		{#if errorText}<p class="tooltip-line" data-testid="picker-error">{errorText}</p>{/if}

		<SourceTree
			nodes={sources}
			activeId={activeSourceId}
			testId="picker-tree"
			{onBrowse}
			{onSearch}
			{onSelect}
			{onError}
		/>

		<details class="picker-manual">
			<summary>Pfad manuell eingeben (optional)</summary>
			<div class="field">
				<label class="label" for="manual-path">Ordnerpfad</label>
				<input
					id="manual-path"
					class="input"
					type="text"
					bind:value={manualPath}
					data-testid="manual-path"
					placeholder="/Volumes/Pioneer/..."
				/>
			</div>
			<button type="button" class="btn btn--ghost" onclick={pickManual}>Pfad verwenden</button>
		</details>

		<p class="tooltip-line" title={missingText}>Noch offen: {missingText}</p>
		<div class="modal-actions">
			<button type="button" class="btn btn--ghost" onclick={onCancel}>Abbrechen</button>
		</div>
	</div>
{/if}

<svelte:window onkeydown={onKeydown} />
