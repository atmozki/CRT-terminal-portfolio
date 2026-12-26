import { clear, masthead } from "../../util/screens.js";
import { channels } from "../agent/index.mjs";

import { prompt, type, currentSession } from "../../util/io.js";
import alert from "../../util/alert.js";
import { setAdmin } from "../../util/clearance.js";

export default async (_, mode) => {
	const mySession = currentSession();
	const user = await prompt(
		["OPERATOR AUTHENTICATION REQUIRED.", "HINT: SUBJECT ALIAS ACCEPTED.", " ", "OPERATOR ID:"],
		mode,
	);

	// Powered off while waiting or verifying
	if (mySession !== currentSession() || mode.signal.aborted) return;

	if (user === "dennis" || user === "atmozki") {
		// The system fills the admin token in by itself
		await type("AUTH TOKEN:  ****************", {
			wait: 35,
			initialWait: 300,
			sound: true,
		});
		await type(["VALIDATING", ".", ".", "."], {
			initialWait: 200,
			lineWait: 200,
		});
		if (mySession !== currentSession() || mode.signal.aborted) return;
		await alert("CLEARANCE GRANTED", mode.signal);
		if (mode.signal.aborted || mySession !== currentSession()) return;
		setAdmin(true);
		clear();
		const terminal = document.querySelector(".terminal");
		masthead(terminal, "STATION 07", "MELBOURNE  //  FIELD OPERATIONS", "LEVEL 5");
		await type("LEVEL 5  //  CLEARANCE GRANTED", {
			initialWait: 70,
			wait: 11,
			finalWait: 70,
			typerClass: "cleared",
		});
		if (mode.signal.aborted || mySession !== currentSession()) return;
		await type(["INCOMING CALL  //  VEGA", " ", ...channels.slice(1)], {
			wait: 10,
			lineWait: 65,
		});
	} else {
		await type(["VERIFICATION FAILED.", "INCIDENT LOGGED. NICE TRY, ANALYST."], {
			wait: 10,
			initialWait: 250,
			lineWait: 75,
		});
	}
};
