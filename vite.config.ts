import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [svelte()],
	server: {
		host: "0.0.0.0",
		port: 5181,
		allowedHosts: true,
		proxy: { "/api": { target: "http://127.0.0.1:8787", changeOrigin: true } },
	},
	test: {
		environment: "jsdom",
		globals: false,
		include: ["src/**/*.{test,spec}.ts", "server/**/*.{test,spec}.ts"],
		setupFiles: ["./src/test/setup.ts"],
	},
	...(process.env.VITEST ? { resolve: { conditions: ["browser"] } } : {}),
});
