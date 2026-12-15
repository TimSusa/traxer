<script lang="ts">
import type { ProviderId } from "../enums";
import type { DeferredItem } from "../types";

let { items, providerId }: { items: readonly DeferredItem[]; providerId: ProviderId } = $props();
</script>

<section class="panel">
	<div class="panel__head">
		<h2 class="panel__title">Entscheidungen</h2>
		<span class="folder-count">{providerId}</span>
	</div>
	{#each items as item (item.id)}
		<div class="deferred-item" data-status={item.status} data-testid={`deferred-${item.id}`}>
			<p class="deferred-question">
				<b>{item.id}</b> {item.question} <em>[{item.status}]</em>
			</p>
			<p class="deferred-missing">Fehlend: {item.missing.join(" · ")}</p>
		</div>
	{/each}
</section>
