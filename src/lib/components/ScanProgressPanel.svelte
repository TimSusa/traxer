<script lang="ts">
import { formatScanProgress, progressPercent } from "../scan-progress";
import type { ScanProgress } from "../types";

let { progress }: { progress: ScanProgress } = $props();
</script>

<section class="scan-progress" data-testid="scan-progress" role="status" aria-live="polite">
	<span class="scan-spinner" aria-hidden="true" data-testid="scan-spinner"></span>
	<div class="scan-progress__body">
		<p class="scan-progress__title">Ordner werden eingelesen …</p>
		<progress
			class="scan-bar"
			value={progressPercent(progress)}
			max="100"
			data-testid="scan-bar"
		></progress>
		<p class="hint" data-testid="scan-detail">{formatScanProgress(progress)}</p>
	</div>
</section>
