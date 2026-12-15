<script lang="ts">
import { getContext } from "svelte";
import { I18N_CONTEXT, type I18nContext } from "../i18n";
import { untrack } from "svelte";
import { MaxTreeRows, SourceNodeKind } from "../enums";
import { SourceNodeKindLabel } from "../labels";
import { flattenSources, isBrowsable } from "../source-tree";
import type { SourceNode } from "../types";
import DisclosureIcon from "./DisclosureIcon.svelte";

let {
	nodes,
	activeId,
	testId,
	searchable = true,
	compact = false,
	title = "",
	initialExpanded = ["host"],
	restorePath = null,
	favorites = [],
	sidebarOpen = true,
	onToggleSidebar,
	onToggleFavorite,
	onExpandedChange,
	onBrowse,
	onSearch,
	onSelect,
	onError,
	onContextMenu,
}: {
	nodes: readonly SourceNode[];
	activeId: string | null;
	testId: string;
	searchable?: boolean;
	compact?: boolean;
	title?: string;
	initialExpanded?: readonly string[];
	restorePath?: string | null | undefined;
	favorites?: readonly string[] | undefined;
	sidebarOpen?: boolean | undefined;
	onToggleSidebar?: (() => void) | undefined;
	onToggleFavorite?: ((node: SourceNode) => void) | undefined;
	onExpandedChange?: ((ids: readonly string[]) => void) | undefined;
	onBrowse: (node: SourceNode) => Promise<readonly SourceNode[]>;
	onSearch: (node: SourceNode, query: string) => Promise<readonly SourceNode[]>;
	onSelect: (selection: { id: string } | { path: string }) => void;
	onError: (message: string) => void;
	onContextMenu?: (node: SourceNode, x: number, y: number) => void;
} = $props();

const t = getContext<I18nContext>(I18N_CONTEXT).t;

let expanded: string[] = $state(untrack(() => [...initialExpanded]));
let restoredPath: string | null = $state(null);
let appliedInitial: string | null = $state(null);
let scrollDone = $state(false);
let children: Record<string, readonly SourceNode[]> = $state({});
let query = $state("");
let results: readonly SourceNode[] = $state([]);
let searchInfo = $state("");
let searchRoot: SourceNode | null = $state(null);
let busy = $state(false);
let focusedId: string | null = $state(null);

let view = $derived(flattenSources(nodes, expanded, children));
let mountedCount = $derived(nodes.filter((node) => node.selectable && node.depth >= 2).length);

async function toggle(node: SourceNode): Promise<void> {
	if (expanded.includes(node.id)) {
		expanded = expanded.filter((id) => id !== node.id);
		onExpandedChange?.(expanded);
		return;
	}
	expanded = [...expanded, node.id];
	onExpandedChange?.(expanded);
	if (!isBrowsable(node)) return;
	searchRoot = node;
	if (children[node.id]) return;
	busy = true;
	try {
		children = { ...children, [node.id]: await onBrowse(node) };
	} catch (error) {
		onError(error instanceof Error ? error.message : String(error));
	} finally {
		busy = false;
	}
}

function onWindowContextMenu(event: MouseEvent): void {
	if (!onContextMenu || !(event.target instanceof HTMLElement)) return;
	const row = event.target.closest(`[data-testid^="${testId}-source-"]`);
	const id = row?.getAttribute("data-source-id");
	const node = view.rows.find((item) => item.node.id === id)?.node;
	if (!node?.path) return;
	event.preventDefault();
	onContextMenu(node, event.clientX, event.clientY);
}

function pick(node: SourceNode): void {
	if (node.selectable) onSelect({ id: node.id });
}

function selectableRows(): readonly (typeof view.rows)[number][] {
	return view.rows.filter((row) => row.node.selectable);
}

/** Shift + Up/Down moves this cursor; Enter activates it. */
export function moveFocus(delta: number): void {
	const rows = selectableRows();
	if (rows.length === 0) return;
	const index = rows.findIndex((row) => row.node.id === focusedId);
	const next = index < 0 ? 0 : (index + delta + rows.length) % rows.length;
	focusedId = rows[next]?.node.id ?? null;
}

export function activateFocused(): void {
	const row = view.rows.find((item) => item.node.id === focusedId);
	if (row?.node.selectable) pick(row.node);
}

/** Re-open the persisted source path after a reload by lazily browsing every prefix. */
async function expandPath(target: string): Promise<void> {
	const ids = ["host", "group-local", "group-volumes", "group-network"];
	let current = "";
	for (const part of target.split("/").filter(Boolean)) {
		current = `${current}/${part}`;
		const node: SourceNode = {
			id: `dir:${current}`,
			name: part,
			kind: SourceNodeKind.Local,
			path: current,
			parentId: null,
			depth: 1,
			selectable: true,
			expandable: true,
			detail: current,
		};
		ids.push(node.id);
		if (children[node.id]) continue;
		try {
			const known = new Set(nodes.map((item) => item.id));
			const found = (await onBrowse(node)).filter((item) => !known.has(item.id));
			children = { ...children, [node.id]: found };
		} catch {
			// a prefix outside the allowed roots simply has no children
		}
	}
	expanded = [...new Set([...expanded, ...ids])];
	onExpandedChange?.(expanded);
}

$effect(() => {
	const key = [...initialExpanded].sort().join("|");
	if (appliedInitial !== key) {
		appliedInitial = key;
		expanded = [...new Set([...expanded, ...initialExpanded])];
	}
});

$effect(() => {
	if (restorePath && restoredPath !== restorePath) {
		restoredPath = restorePath;
		void expandPath(restorePath);
	}
});

$effect(() => {
	if (!scrollDone && restorePath && activeId && view.rows.some((row) => row.node.id === activeId)) {
		scrollDone = true;
		document
			.querySelector(`[data-source-id="${CSS.escape(activeId)}"]`)
			?.scrollIntoView({ block: "nearest" });
	}
});

$effect(() => {
	const ids = selectableRows().map((row) => row.node.id);
	if (focusedId !== null && !ids.includes(focusedId)) focusedId = null;
});

$effect(() => {
	const needle = query.trim();
	const root = searchRoot;
	if (!searchable || needle.length < 2 || !root || !isBrowsable(root)) {
		results = [];
		searchInfo = "";
		return;
	}
	let cancelled = false;
	void onSearch(root, needle).then((found) => {
		if (cancelled) return;
		results = found;
		searchInfo = `${found.length} Treffer in ${root.name}`;
	});
	return () => {
		cancelled = true;
	};
});
</script>

{#if title}
	<div class="panel__head">
		<h2 class="panel__title">{title}</h2>
		<span class="folder-count">{mountedCount}</span>
		{#if onToggleSidebar}
			<button
				type="button"
				class="tree-head-toggle"
				data-testid="sidebar-toggle"
				aria-label={t("sources")}
				aria-pressed={sidebarOpen}
				title={t(sidebarOpen ? "hideSidebar" : "showSidebar")}
				onclick={onToggleSidebar}>☰</button
			>
		{/if}
	</div>
{/if}

{#if searchable}
	<div class="picker-search">
		<input
			class="input"
			type="search"
			placeholder={t("tooltipSearch")}
			bind:value={query}
			data-testid="picker-search"
			aria-label="Ordner suchen"
		/>
		<span class="picker-search__info" data-testid="picker-search-info">
			{searchRoot ? `Suche in: ${searchRoot.name}` : "Zum Suchen einen Ordner aufklappen"}
		</span>
	</div>
	{#if results.length > 0}
		<div class="picker-results" data-testid="picker-results">
			<p class="panel__title">{searchInfo}</p>
			{#each results as node (node.id)}
				<button type="button" class="tree-row" onclick={() => pick(node)}>
					<span class="tree-badge">{SourceNodeKindLabel[node.kind]}</span>
					<span class="tree-name">{node.name}</span>
					<span class="tree-detail">{node.path}</span>
				</button>
			{/each}
		</div>
	{/if}
{/if}

<div class="source-tree" data-testid={testId}>
	{#each view.rows as row (row.node.id)}
		<div
			class="tree-row"
			class:is-active={activeId === row.node.id}
			class:is-focused={focusedId === row.node.id}
			data-focused={focusedId === row.node.id}
			style:padding-left={`${4 + row.depth * 16}px`}
			data-testid={`${testId}-source-${row.node.id}`}
			data-source-id={row.node.id}
		>
			{#if row.node.expandable}
				<button
					type="button"
					class="tree-chevron"
					aria-label={`${row.node.name} ${expanded.includes(row.node.id) ? "zuklappen" : "aufklappen"}`}
					aria-expanded={expanded.includes(row.node.id)}
					title={t(expanded.includes(row.node.id) ? "tooltipCollapse" : "tooltipExpand")}
					data-testid={`${testId}-expand-${row.node.id}`}
					onclick={() => void toggle(row.node)}
				><DisclosureIcon open={expanded.includes(row.node.id)} /></button>
			{:else}
				<span class="tree-chevron tree-chevron--empty" aria-hidden="true"></span>
			{/if}
			{#if row.node.selectable}
				<button
					type="button"
					class="tree-name"
					title={row.node.path}
					data-testid={`${testId}-pick-${row.node.id}`}
					onclick={() => pick(row.node)}
				>{row.node.name}</button>
			{:else}
				<span class="tree-name tree-name--static">{row.node.name}</span>
			{/if}
			{#if onToggleFavorite && row.node.selectable && row.node.path}
				<button
					type="button"
					class="tree-fav"
					class:is-fav={favorites.includes(row.node.path)}
					title={favorites.includes(row.node.path) ? "Favorit entfernen" : "Als Favorit hinzufügen"}
					aria-label={`${row.node.name} als Favorit`}
					data-testid={`${testId}-fav-${row.node.id}`}
					onclick={() => onToggleFavorite?.(row.node)}
				>{favorites.includes(row.node.path) ? "★" : "☆"}</button>
			{/if}
			{#if !compact}
				<span class="tree-badge">{SourceNodeKindLabel[row.node.kind]}</span>
				<span class="tree-detail">{row.node.detail}</span>
			{/if}
		</div>
	{/each}
	{#if view.hidden > 0}
		<p class="hint">+{view.hidden} weitere Ordner — max. {MaxTreeRows} Zeilen, Unterordner wählen.</p>
	{/if}
	{#if busy}<p class="hint">Ordner werden geladen …</p>{/if}
</div>

<svelte:window oncontextmenu={onWindowContextMenu} />