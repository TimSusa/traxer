<script lang="ts">
import { getContext } from "svelte";
import { I18N_CONTEXT, type I18nContext } from "../i18n";
import SourceTree from "./SourceTree.svelte";
import type { SourceNode } from "../types";

let {
	sources,
	activeSourceId,
	onBrowse,
	onSearch,
	onSelect,
	onError,
	onSourceMenu,
	initialExpanded = ["host"],
	restorePath = null,
	favorites = [],
	sidebarOpen = true,
	onToggleSidebar,
	onToggleFavorite,
	onExpandedChange,
}: {
	sources: readonly SourceNode[];
	activeSourceId: string | null;
	onBrowse: (node: SourceNode) => Promise<readonly SourceNode[]>;
	onSearch: (node: SourceNode, query: string) => Promise<readonly SourceNode[]>;
	onSelect: (selection: { id: string } | { path: string }) => void;
	onError: (message: string) => void;
	onSourceMenu: (node: SourceNode, x: number, y: number) => void;
	initialExpanded?: readonly string[] | undefined;
	restorePath?: string | null | undefined;
	favorites?: readonly string[] | undefined;
	sidebarOpen?: boolean | undefined;
	onToggleSidebar?: (() => void) | undefined;
	onToggleFavorite?: ((node: SourceNode) => void) | undefined;
	onExpandedChange?: ((ids: readonly string[]) => void) | undefined;
} = $props();

const t = getContext<I18nContext>(I18N_CONTEXT).t;

let tree: { moveFocus(delta: number): void; activateFocused(): void } | null = $state(null);

export function moveFocus(delta: number): void {
	tree?.moveFocus(delta);
}

export function activateFocused(): void {
	tree?.activateFocused();
}
</script>

<section class="source-list" aria-label="Gemountete Datenquellen" data-testid="source-list">
	<SourceTree
		bind:this={tree}
		nodes={sources}
		activeId={activeSourceId}
		testId="sidebar-tree"
		searchable={false}
		compact={true}
		title={t("sources")}
		{sidebarOpen}
		{onToggleSidebar}
		{initialExpanded}
		{restorePath}
		{favorites}
		{onToggleFavorite}
		{onExpandedChange}
		{onBrowse}
		{onSearch}
		{onSelect}
		{onError}
		onContextMenu={onSourceMenu}
	/>
	<p class="hint">{t("sidebarHint")}</p>
</section>