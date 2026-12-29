import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "saimantrajapam-api",
		compatibilityDate: "2026-11-07",
		entrypoint: "index.ts",
		observability: {
			enabled: true,
		},
		domains: [
			"saimantrajapam-api.s9veda.org",
		],
	},
});
