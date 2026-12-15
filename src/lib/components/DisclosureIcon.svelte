<script lang="ts">
let { open = false }: { open?: boolean } = $props();
</script>

<svg
	class="disclosure"
	class:is-open={open}
	viewBox="0 0 16 16"
	width="16"
	height="16"
	aria-hidden="true"
	data-open={open}
>
	<path
		d="M6 3.5 L10.5 8 L6 12.5"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
</svg>
