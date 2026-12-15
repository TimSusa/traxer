<script lang="ts">
import { onMount } from "svelte";
import WaveSurfer from "wavesurfer.js";
import { WaveformHeight } from "../enums";
import { seekStart, startOnReady } from "../playback-policy";

let {
	url,
	autoplay,
	volume,
	onReady,
	onError,
	onSeek,
	onPlayingChange,
	onTimeUpdate,
}: {
	url: string;
	autoplay: boolean;
	volume: number;
	onReady: (durationSec: number) => void;
	onError: (message: string) => void;
	onSeek: (timeSec: number) => void;
	onPlayingChange: (playing: boolean) => void;
	onTimeUpdate: (timeSec: number) => void;
} = $props();

let host: HTMLDivElement;
let wavesurfer: WaveSurfer | null = null;
let ready = $state(false);
let phase = $state("created");
let clockFrame = 0;
let gestureSeen = false;

/** Browsers may suspend the context until one real pointer/key gesture. */
function canAutoplay(): boolean {
	return gestureSeen || (navigator.userActivation?.hasBeenActive ?? false);
}

function markGesture(): void {
	gestureSeen = true;
}

function startClock(): void {
	if (clockFrame) return;
	const tick = (): void => {
		onTimeUpdate(wavesurfer?.getCurrentTime() ?? 0);
		clockFrame = requestAnimationFrame(tick);
	};
	tick();
}

function stopClock(): void {
	if (clockFrame) cancelAnimationFrame(clockFrame);
	clockFrame = 0;
}

export function playPause(): void {
	void wavesurfer?.playPause().catch(() => undefined);
}

export function stop(): void {
	wavesurfer?.stop();
	onPlayingChange(false);
}

onMount(() => {
	document.addEventListener("pointerdown", markGesture, { capture: true, once: true });
	document.addEventListener("keydown", markGesture, { capture: true, once: true });
	wavesurfer = WaveSurfer.create({
		container: host,
		height: WaveformHeight,
		waveColor: "#5ce1b9",
		progressColor: "#7aa2ff",
		cursorColor: "#eef2f8",
		barWidth: 2,
		barGap: 1,
		barRadius: 2,
		normalize: true,
		backend: "WebAudio",
	});
	wavesurfer.on("ready", (duration: number) => {
		const start = startOnReady(autoplay, canAutoplay());
		phase = start === null && autoplay ? "awaiting-gesture" : "ready";
		onReady(duration);
		if (start !== null) void wavesurfer?.play(start).catch(() => undefined);
	});
	wavesurfer.on("interaction", (newTime: number) => {
		const start = seekStart(newTime);
		onSeek(start);
		void wavesurfer?.play(start).catch(() => undefined);
	});
	wavesurfer.on("play", () => {
		onPlayingChange(true);
		startClock();
	});
	wavesurfer.on("pause", () => {
		onPlayingChange(false);
		stopClock();
	});
	wavesurfer.on("finish", () => {
		onPlayingChange(false);
		stopClock();
	});
	wavesurfer.on("timeupdate", (time: number) => onTimeUpdate(time));
	wavesurfer.on("error", (error: Error) => {
		phase = `error:${error.message}`;
		onError(error.message);
	});
	ready = true;
	return () => {
		document.removeEventListener("pointerdown", markGesture, { capture: true });
		document.removeEventListener("keydown", markGesture, { capture: true });
		stopClock();
		wavesurfer?.destroy();
		wavesurfer = null;
	};
});

$effect(() => {
	const nextUrl = url;
	if (!ready || !wavesurfer || !nextUrl) return;
	phase = "loading";
	try {
		void wavesurfer
			.load(nextUrl)
			.then(() => {
				phase = "loaded";
			})
			.catch((error: unknown) => {
				const name = error instanceof Error ? error.name : "";
				if (name === "AbortError") return;
				phase = `error:${String(error)}`;
				onError(error instanceof Error ? error.message : String(error));
			});
	} catch (error) {
		phase = `throw:${String(error)}`;
		onError(error instanceof Error ? error.message : String(error));
	}
});

$effect(() => {
	const nextVolume = volume;
	if (ready && wavesurfer) wavesurfer.setVolume(nextVolume);
});
</script>

<div class="waveform-host" bind:this={host} data-testid="wavesurfer" data-phase={phase}></div>
