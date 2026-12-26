import { input, type, currentSession } from "../../util/io.js";
import { clear } from "../../util/screens.js";
import { isAdmin, setAdmin, caseNotes, newCase } from "../../util/clearance.js";
import { beginOutput } from "../../util/output.js";
import { hail, respond, options, result } from "./case.mjs";

export const channels = [
	"LEVEL 5 // FIELD COMMS",
	"  agent ....... open a line to Vega",
	"  logout ...... return to guest access",
];

const speed = { wrap: true, initialWait: 115, wait: 10, finalWait: 45 };
export default async function agent(args, mode) {
	if (!isAdmin()) {
		await type("FIELD COMMS LOCKED. USE LOGIN FOR LEVEL 5.", speed);
		return;
	}
	const id = currentSession();
	const { signal } = mode;
	const notes = caseNotes;
	if (notes.outcome) {
		if (args !== "replay") {
			await type("WREN // " + result(notes).label + ". Type AGENT REPLAY to start again.", speed);
			return;
		}
		Object.assign(notes, newCase());
	}
	const transmit = async (lines) => {
		for (const [i, line] of lines.entries()) {
			if (signal.aborted) return;
			await type((i ? "" : "VEGA > ") + line, {
				...speed,
				initialWait: i ? 220 : 120,
				typerClass: i ? "continuation" : "vega",
			});
		}
	};
	mode.exitButton("END CALL");
	await type("CH 07  //  VEGA  //  SIMULATION", { ...speed, typerClass: "channel" });
	if (signal.aborted) return;
	await transmit(hail(notes));
	let hint = "";
	while (!signal.aborted && !notes.outcome) {
		const choices = options(notes).map(([, label]) => label);
		const line = await input({ reply: "agent", signal, choices, hint });
		if (signal.aborted || line === null) break;
		if (!line) continue;
		if (/^logout[.!]?$/.test(line)) {
			setAdmin(false);
			clear();
			beginOutput();
			await type("CHANNEL CLOSED. GUEST ACCESS RESTORED.", speed);
			return;
		}
		if (
			/^(bye|goodbye|exit|quit|end|end call|hang up|disconnect|over and out|sign off|out)[.!]?$/.test(
				line,
			)
		)
			break;
		const answer = respond(notes, line);
		hint = answer.hint || "";
		if (answer.lines.length) {
			beginOutput();
			await transmit(answer.lines);
		}
	}
	if (currentSession() !== id) return;
	const end = document.createElement("div");
	end.className = "channel";
	end.textContent = notes.outcome
		? "CASE CLOSED // " + result(notes).label
		: "LINE CLOSED // TYPE AGENT TO RESUME";
	document.querySelector(".terminal").append(end);
}
