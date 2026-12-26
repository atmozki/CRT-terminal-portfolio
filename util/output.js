// A skip belongs to one run of output. Prompts and games have their own keys.
let current = null;
let held = false;
let lastSkip = -Infinity;
const hint = document.createElement("button");
hint.id = "skip-output";
hint.type = "button";
hint.hidden = true;
hint.textContent = matchMedia("(pointer:coarse)").matches ? "[ TAP TO SKIP ]" : "[ SPACE TO SKIP ]";
hint.setAttribute("aria-keyshortcuts", "Space");
document.getElementById("crt").append(hint);

export function beginOutput() {
	endOutput();
	current = new AbortController();
	hint.hidden = false;
}
export function endOutput() {
	current = null;
	hint.hidden = true;
}
export function outputSignal() {
	return current?.signal;
}
function skip() {
	hint.hidden = true;
	current?.abort();
}
hint.addEventListener("click", (event) => {
	event.stopPropagation();
	skip();
});
document.addEventListener(
	"keydown",
	(event) => {
		if (event.code !== "Space" && event.key !== " ") return;
		if (held && event.repeat) {
			event.preventDefault();
			event.stopImmediatePropagation();
			return;
		}
		// Swallow a second tap only at a still-empty prompt just after skipping.
		if (
			event.target.matches?.("#input[contenteditable=true]") &&
			!event.target.textContent &&
			performance.now() - lastSkip < 300
		) {
			event.preventDefault();
			return;
		}
		if (!current || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
		if (event.target.closest?.('input,textarea,[contenteditable="true"]')) return;
		event.preventDefault();
		event.stopImmediatePropagation();
		held = true;
		lastSkip = performance.now();
		skip();
	},
	true,
);
document.addEventListener(
	"keyup",
	(event) => {
		if (held && (event.code === "Space" || event.key === " ")) {
			held = false;
			event.stopImmediatePropagation();
		}
	},
	true,
);
window.addEventListener("blur", () => {
	held = false;
});
export { skip as skipOutput };
