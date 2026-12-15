<script lang="ts">
import { getContext } from "svelte";
import { I18N_CONTEXT, type I18nContext } from "../i18n";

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

const t = getContext<I18nContext>(I18N_CONTEXT).t;

function basename(folderPath: string): string {
	return folderPath.split("/").filter(Boolean).pop() ?? folderPath;
}
function available(folderPath: string): boolean | undefined {
	return availability[folderPath];
}
</script>

<section class="favorites-panel" data-testid="favorites-panel" aria-label={t("favourites")}>
	<div class="favorites-head">
		<h2 class="panel__title">{t("favourites")}</h2>
		<button
			type="button"
			class="btn btn--tiny btn--ghost"
			title={t("refreshFavorites")}
			aria-label={t("refreshFavorites")}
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
				aria-label={`${t("openFavorite")}: ${folderPath}`}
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
					{t("favoriteUnknown")}
				{:else if available(folderPath)}
					{t("favoriteAvailable")}
				{:else}
					{t("favoriteUnavailable")}
				{/if}
			</span>
			<button
				type="button"
				class="favorite-remove"
				title={t("removeFavorite")}
				aria-label={t("removeFavorite")}
				data-testid="favorite-remove"
				onclick={() => onRemove(folderPath)}>✕</button
			>
		</div>
	{:else}
		<p class="hint">{t("favoriteEmpty")}</p>
	{/each}
</section>
