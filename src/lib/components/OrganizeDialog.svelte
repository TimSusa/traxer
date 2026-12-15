<script lang="ts">
import { FolderId, MoveTargetKind, OrganizeMode, Requirement } from "../enums";
import type { MoveTarget, OrganizeDraft } from "../types";

let {
	mode,
	targets,
	selectedCount,
	missingText,
	initialTargetFolderId,
	onSubmit,
	onCancel,
}: {
	mode: OrganizeMode;
	/** Absolute destination folders chosen by the user, never the source tree. */
	targets: readonly string[];
	selectedCount: number;
	missingText: string;
	initialTargetFolderId: string;
	onSubmit: (draft: OrganizeDraft) => void;
	onCancel: () => void;
} = $props();

function defaultTarget(): string {
	return initialTargetFolderId !== FolderId.All
		? initialTargetFolderId
		: (targets[0] ?? FolderId.All);
}

function snapshot() {
	const target = defaultTarget();
	return { name: "", parentFolderId: target, targetFolderId: target };
}

function basename(folderPath: string): string {
	return folderPath.split("/").filter(Boolean).pop() ?? folderPath;
}

let form: ReturnType<typeof snapshot> = $state(snapshot());
let isCreate = $derived(mode === OrganizeMode.CreateFolder);

function submit(event: SubmitEvent): void {
	event.preventDefault();
	const target: MoveTarget = isCreate
		? {
				kind: MoveTargetKind.CreateFolder,
				parentFolderId: form.parentFolderId,
				name: form.name.trim() || "Neuer Ordner",
			}
		: { kind: MoveTargetKind.ExistingFolder, folderId: form.targetFolderId };
	onSubmit({ mode, target });
}

function onKeydown(event: KeyboardEvent): void {
	if (event.key === "Escape") onCancel();
}
</script>

<button type="button" class="modal-backdrop" aria-label="Dialog schließen" onclick={onCancel}
></button>
<div class="modal" role="dialog" aria-modal="true" aria-labelledby="organize-title">
	<div class="panel__head">
		<h2 id="organize-title" class="panel__title">
			{isCreate ? "Neuen Zielordner erstellen" : "In Zielordner verschieben"}
		</h2>
		<button type="button" class="btn btn--tiny btn--ghost" onclick={onCancel}>✕</button>
	</div>
	<p class="hint">
		{selectedCount} ausgewählte Tracks werden real in einen gewählten Zielordner verschoben
		({Requirement.R19}).
	</p>
	<form onsubmit={submit}>
		{#if isCreate}
			<div class="field">
				<label class="label" for="folder-name">Ordnername</label>
				<input
					id="folder-name"
					class="input"
					type="text"
					bind:value={form.name}
					placeholder="z. B. Favorites"
					data-testid="folder-name"
				/>
			</div>
			<div class="field">
				<label class="label" for="folder-parent">In Zielordner</label>
				<select
					id="folder-parent"
					class="select"
					bind:value={form.parentFolderId}
					data-testid="folder-parent"
				>
					{#each targets as target (target)}
						<option value={target}>{basename(target)} — {target}</option>
					{/each}
				</select>
			</div>
		{:else}
			<div class="field">
				<label class="label" for="folder-target">Zielordner</label>
				<select
					id="folder-target"
					class="select"
					bind:value={form.targetFolderId}
					data-testid="folder-target"
				>
					{#each targets as target (target)}
						<option value={target}>{basename(target)} — {target}</option>
					{/each}
					{#if targets.length === 0}
						<option value={FolderId.All}>Noch kein Zielordner — bitte über + wählen</option>
					{/if}
				</select>
			</div>
		{/if}
		<p class="tooltip-line" title={missingText}>
			Schreibrechte werden vor jeder Operation geprüft ({Requirement.R19}). Noch offen: {missingText}
		</p>
		<div class="modal-actions">
			<button type="button" class="btn btn--ghost" onclick={onCancel}>Abbrechen</button>
			<button type="submit" class="btn btn--primary" data-testid="organize-submit">
				{isCreate ? "Ordner erstellen & verschieben" : "Verschieben"}
			</button>
		</div>
	</form>
</div>

<svelte:window onkeydown={onKeydown} />
