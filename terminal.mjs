import { setupSound } from "./sound/index.js";
import { type } from "./util/io.js";

import { registerHandlers } from "./util/ui.mjs";
import { startIdleWatch } from "./util/idle.js";

async function onLoad() {
	// Check for query parameters in the URL, e.g. ?command=help&fullscreen=1
	const urlParams = new URLSearchParams(window.location.search);
	const command = urlParams.get("command");
	const debugParam = urlParams.get("debug");

	// Set up click event handlers for UI buttons
	registerHandlers();
	setupSound();

	// The terminal speaks up when the operator goes quiet
	startIdleWatch();

	// If a command is passed in the URL, execute that immediately
	if (command || debugParam) {
		run(command, debugParam);
	} else {
		const { power } = await import("./util/power.js");
		const { boot } = await import("./util/screens.js");
		power();
		boot();
	}
}

async function run(command, debug) {
	const { power } = await import("./util/power.js");
	const { parse } = await import("./util/io.js");

	// Turns on the screen
	await power();
	const { currentSession } = await import("./util/io.js");
	const session = currentSession();

	// Run the command (setting debug param will skip typing the command)
	if (command) {
		if (!debug) {
			await type("> " + command, {
				initialWait: 3000,
				finalWait: 1500,
			});
		}
		try {
			await parse(command);
		} catch (e) {
			await type(e.message);
		}
		if (currentSession() !== session) return;
	}

	// After the command is finished, show the main terminal
	const { main } = await import("./util/screens.js");
	main();
}

onLoad();
