<script lang="ts">
import { getContext } from "svelte";
import { I18N_CONTEXT, type I18nContext } from "../i18n";
import { formatEvent } from "../events";
import type { AppEvent } from "../types";

let { events, onTrigger }: { events: readonly AppEvent[]; onTrigger: () => void } = $props();

const t = getContext<I18nContext>(I18N_CONTEXT).t;

let newest = $derived(events.length > 0 ? events[events.length - 1] : undefined);
</script>

<section class="panel">
	<div class="panel__head">
		<h2 class="panel__title">Ereignisse · Event + Provider</h2>
		<button type="button" class="btn btn--tiny btn--ghost" data-testid="trigger-btn" title={t("tooltipRefreshEvents")} onclick={onTrigger}>
			Trigger
		</button>
	</div>
	<p class="event-latest" data-testid="event-latest">
		{#if newest}{formatEvent(newest)}{:else}Noch keine Ereignisse.{/if}
	</p>
	<ul class="event-log" data-testid="event-log">
		{#each [...events].reverse() as event (event.seq)}
			<li class="event-row"><code>{formatEvent(event)}</code></li>
		{/each}
	</ul>
</section>