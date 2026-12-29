import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "saimantrajapam-web",
		compatibilityDate: "2025-10-01",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "../cloudflare/server.mjs",
		observability: {
			enabled: true,
		},
		triggers: [
			triggers.fetch({
				pattern: "saimantrajapam.s9veda.org/*",
				zone: "s9veda.org",
			}),
		],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
