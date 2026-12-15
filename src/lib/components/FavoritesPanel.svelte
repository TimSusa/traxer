<script lang="ts">
let {
	favorites,
	availability,
	onSelect,
	onRemove,
	onRefresh,
}: {
	favorites: readonly string[];
	availability: Record<string, boolean>;
	onSelect: (path: string) => void;
	onRemove: (path: string) => void;
	onRefresh: () => void;
} = $props();

function basename(folderPath: string): string {
	return folderPath.split("/").filter(Boolean).pop() ?? folderPath;
}

function available(folderPath: string): boolean | undefined {
	return availability[folderPath];
}
</script>

<section class="favorites-panel" data-testid="favorites-panel" aria-label="Favoriten">
	<div class="favorites-head">
		<h2 class="panel__title">Favoriten</h2>
		<button
			type="button"
			class="btn btn--tiny btn--ghost"
			title="Verfügbarkeit erneut prüfen"
			data-testid="favorites-refresh"
			onclick={onRefresh}>↻</button
		>
	</div>
	{#each favorites as folderPath (folderPath)}
		<div class="favorite-row" data-testid="favorite-row" data-path={folderPath}>
			<button
				type="button"
				class="favorite-name"
				disabled={available(folderPath) === false}
				title={folderPath}
				data-testid="favorite-open"
				onclick={() => onSelect(folderPath)}
			>{basename(folderPath)}</button
		>
			<span
				class="favorite-status"
				class:is-offline={available(folderPath) === false}
				data-testid="favorite-status"
			>
				{#if available(folderPath) === undefined}
					…
				{:else if available(folderPath)}
					verfügbar
				{:else}
					nicht verfügbar
				{/if}
			</span>
			<button
				type="button"
				class="favorite-remove"
				title="Favorit entfernen"
				aria-label={`Favorit ${basename(folderPath)} entfernen`}
				data-testid="favorite-remove"
				onclick={() => onRemove(folderPath)}>✕</button
			>
		</div>
	{:else}
		<p class="hint">Noch keine Favoriten. Stern im Datenquellen-Baum oder Rechtsklick → „Als Favorit".</p>
	{/each}
</section>
