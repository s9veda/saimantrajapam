import { defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "saimantrajapam-web",
		compatibilityDate: "2025-10-01",
		observability: {
			enabled: true,
		},
		assets: {
			notFoundHandling: "single-page-application",
		},
		triggers: [
			triggers.fetch({
				pattern: "saimantrajapam.s9veda.org/*",
				zone: "s9veda.org",
			}),
		],
	},
});
