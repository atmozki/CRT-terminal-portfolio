import { channels } from "../agent/index.mjs";
import { isAdmin } from "../../util/clearance.js";
import { type } from "../../util/io.js";

const output = [
	" ",
	"AVAILABLE QUERIES",
	"---------------------------------------------",
	" ",
	"RECORD QUERIES",
	"  profile ..... subject summary",
	"  skills ...... capability readout",
	"  projects .... field operations log",
	"  contacts .... open comm channels",
	"  dossier ..... print the full subject file",
	"  scan ........ run a live subject scan",
	"  about ....... about this terminal",
	" ",
	"SYSTEM",
	"  trace ....... trace this connection",
	"  clear ....... wipe the screen",
	"  reboot ...... restart the terminal",
	"  quit ........ terminate uplink",
	" ",
	"RECREATION",
	"  dino, matrix, hackerman, screensaver,",
	"  cowsay, joke, fire",
	" ",
];

const loginHint = [
	"RESTRICTED FUNCTIONS DETECTED.",
	"TYPE LOGIN TO REQUEST HIGHER CLEARANCE.",
	" ",
];

const typeOptions = { wait: 8, lineWait: 80, initialWait: 400 };

export { output, typeOptions };

export default async function extraCommands() {
	await type(isAdmin() ? channels : loginHint, typeOptions);
}
