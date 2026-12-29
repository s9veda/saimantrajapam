import { defineWranglerConfig } from "wrangler/experimental-config";

export default defineWranglerConfig({
	baseDir: "../dist",
	findAdditionalModules: true,
	rules: [
		{
			type: "CommonJS",
			globs: [
				"server/**/*.js",
			],
			fallthrough: true,
		},
		{
			type: "Text",
			globs: [
				"server/**/*.json",
			],
			fallthrough: true,
		},
		{
			type: "Data",
			globs: [
				"server/**/*.map",
			],
			fallthrough: true,
		},
	],
	assetsDirectory: "../dist/client",
});
