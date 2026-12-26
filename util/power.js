import { click } from "../sound/index.js";
import { boot } from "./screens.js";
import { newSession } from "./io.js";

/** Turn on the terminal */
function on() {
	click();
	power();
	boot();
}

/** Turn off the terminal */
function off() {
	click();
	// End the session so whatever is typing or waiting for
	// input stops, instead of resuming on the next power on
	newSession();
	document.querySelectorAll("#crt > .fullscreen").forEach((node) => node.remove());
	document.querySelector(".terminal").replaceChildren();
	power(false);
}

function power(on = true) {
	document.querySelector("#slider").classList.toggle("on", on);
	document.querySelector("#switch").checked = !on;

	document.getElementById("monitor").classList.toggle("turn-off", !on);
	document.getElementById("monitor").classList.toggle("off", !on);
	return;
}

export { power, on, off };
