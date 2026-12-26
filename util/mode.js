// One command owns the CRT until it returns, is dismissed, or loses power.
let active;

export function exitMode() {
	if (!active) return false;
	active.close();
	return true;
}

export function startMode() {
	exitMode();
	const controller = new AbortController();
	const { signal } = controller;
	const done = new Promise((resolve) =>
		signal.addEventListener("abort", () => resolve(), { once: true }),
	);
	function close() {
		if (active?.signal === signal) active = undefined;
		controller.abort();
	}

	function exitButton(label = "EXIT") {
		const button = document.createElement("button");
		button.className = "exit-mode";
		button.type = "button";
		button.textContent =
			"[ " + (matchMedia("(pointer:coarse)").matches ? "" : "ESC · ") + label + " ]";
		button.addEventListener(
			"click",
			(e) => {
				e.stopPropagation();
				close();
			},
			{ signal },
		);
		document.querySelector("#crt").append(button);
		signal.addEventListener("abort", () => button.remove(), { once: true });
		return button;
	}

	function dismissOnInput() {
		document.addEventListener(
			"keydown",
			(e) => {
				if (e.repeat || e.key === "F11" || e.target.closest("#controls")) return;
				e.preventDefault();
				close();
			},
			{ signal },
		);
		document.querySelector("#crt").addEventListener("click", close, { signal });
		return done;
	}

	active = { signal, close, done, exitButton, dismissOnInput };
	return active;
}
