import { startMode, exitMode } from "./mode.js";
import { beginOutput, endOutput, outputSignal, skipOutput } from "./output.js";
import { typeSound } from "../sound/index.js";
import pause from "./pause.js";
import { loadTemplates } from "./screens.js";

// Command history
let prev = getHistory();

// Session generation. Bumped when the monitor powers off or (re)boots,
// so typing and input loops from the previous session notice they are
// stale and stop, instead of running on top of the new session.
let session = 0;
let sessionController = new AbortController();

function newSession() {
	exitMode();
	endOutput();
	session += 1;
	sessionController.abort();
	sessionController = new AbortController();
	return session;
}

function currentSession() {
	return session;
}

function getHistory() {
	let storage;
	try {
		storage = localStorage.getItem("commandHistory");
	} catch {}
	let prev;
	if (storage) {
		try {
			let json = JSON.parse(storage);
			prev = Array.isArray(json) ? json.filter((entry) => typeof entry === "string") : [];
			// Old builds stored a login response immediately ahead of "login"
			// in newest-first history. Migrate once, preserving other commands.
			if (!localStorage.getItem("crtCommandsOnly")) {
				prev = prev.filter((entry, i) => prev[i + 1]?.split(" ")[0] !== "login");
				try {
					localStorage.setItem("commandHistory", JSON.stringify(prev));
					localStorage.setItem("crtCommandsOnly", "1");
				} catch {}
			}
		} catch (e) {
			prev = [];
		}
	} else {
		prev = [];
	}
	return prev;
}

function addToHistory(cmd) {
	prev = [cmd, ...prev];

	try {
		localStorage.setItem("commandHistory", JSON.stringify(prev));
		localStorage.setItem("crtCommandsOnly", "1");
	} catch (e) {}
}

/**
 * Convert a character that needs to be typed into something that can be shown on the screen.
 * Newlines becomes <br>
 * Tabs become three spaces.
 * Spaces become &nbsp;
 * */
function getChar(char) {
	let result;
	if (typeof char === "string") {
		if (char === "\n") {
			result = document.createElement("br");
		} else if (char === "\t") {
			let tab = document.createElement("span");
			tab.innerHTML = "&nbsp;&nbsp;&nbsp;";
			result = tab;
		} else if (char === " ") {
			let space = document.createElement("span");
			space.innerHTML = "&nbsp;";
			space.classList.add("char");
			result = space;
		} else {
			let span = document.createElement("span");
			span.classList.add("char");
			span.textContent = char;
			result = span;
		}
	}
	return result;
}

/**
 * Types the given text on the screen
 * @param {String|Array<String>} text Text to type
 * @param {Object} options Typer config
 * @param {Number} options.wait Time (ms) to wait between characters.
 * @param {Number} options.lineWait If text is an array of strings, it will wait this amount (ms) between lines
 * @param {Number} options.finalWait Time (ms) to wait when finished.
 * @param {String} options.typerClass Class to add to the typing container, in order to style is with CSS
 * @param {Boolean} options.useContainer If true, types text into the container element (3rd parameter). If false, creates a new div
 * @param {Boolean} options.stopBlinking Stop blinking when typing is done
 * @param {Boolean} options.processChars Whether to preprocess spaces, tabs and newlines to &nbsp; (3x&nbsp;) and <br>
 * @param {Boolean} options.clearContainer Clear container before typing
 * @param {Element} container DOM element where text will be typed
 */
async function type(text, options = {}, container = document.querySelector(".terminal")) {
	if (!text) return Promise.resolve();
	if (
		!outputSignal() &&
		!options.useContainer &&
		!document.querySelector('[contenteditable="true"],#crt .fullscreen,#monitor.off')
	)
		beginOutput();
	const signal = outputSignal();

	let {
		wait = 30,
		initialWait = 1000,
		finalWait = 500,
		lineWait = 100,
		typerClass = "",
		useContainer = false,
		stopBlinking = true,
		processChars = true,
		clearContainer = false,
		sound = false,
	} = options;

	// If text is an array, e.g. type(['foo', 'bar'])
	if (processChars && Array.isArray(text)) {
		const mySession = session;
		for (const t of text) {
			// Stop typing lines that belong to a dead session
			if (mySession !== session) return;
			await type(
				t,
				{
					...options,
					initialWait: lineWait,
					finalWait: lineWait,
				},
				container,
			);
		}
		return;
	}

	const mySession = session;
	let interval;
	return new Promise(async (resolve) => {
		if (interval) {
			clearInterval(interval);
			interval = null;
		}
		// Create a div where all the characters can be appended to (or use the given container)
		let typer = useContainer ? container : document.createElement("div");
		typer.classList.add("typer", "active");

		if (typerClass) {
			typer.classList.add(typerClass);
		}
		// Handy if reusing the same container
		if (clearContainer) {
			container.innerHTML = "&nbsp;";
		}

		if (!useContainer) {
			container.insertBefore(typer, options.before ?? null);
		}

		if (initialWait) {
			await pause(initialWait / 1000);
		}

		// The session may have ended while we were waiting
		if (mySession !== session) {
			typer.classList.remove("active");
			resolve();
			return;
		}

		let queue = text;
		if (processChars) {
			queue = text.split("");
		}

		let prev;
		let soundTick = 0;
		let finished = false;

		function finishLine() {
			if (finished) return;
			finished = true;
			clearInterval(interval);
			signal?.removeEventListener("abort", finishLine);
			if (mySession === session && queue.length) {
				if (processChars) {
					const tail = options.wrap
						? queue.join("")
						: queue.join("").replaceAll(" ", "\u00a0").replaceAll("\t", "\u00a0".repeat(3));
					tail.split("\n").forEach((part, i) => {
						if (i) typer.append(document.createElement("br"));
						typer.append(part);
					});
				} else {
					typer.append(...queue);
				}
				scroll(container);
			}
			if (stopBlinking) typer.classList.remove("active");
			resolve();
		}

		if (signal?.aborted) {
			finishLine();
			return;
		}
		signal?.addEventListener("abort", finishLine, { once: true });
		interval = setInterval(async () => {
			if (mySession !== session) {
				finishLine();
				return;
			}
			if (!queue.length) {
				clearInterval(interval);
				await pause(finalWait / 1000);
				finishLine();
				return;
			}
			const char = queue.shift();
			if (processChars && prev && prev.firstChild?.nodeType === Node.TEXT_NODE) {
				prev.replaceWith(prev.firstChild);
			}
			const element =
				options.wrap && char === " "
					? document.createTextNode(" ")
					: processChars
						? getChar(char)
						: char;
			if (element) {
				typer.appendChild(element);
				scroll(container);
				if (sound && soundTick++ % 2 === 0) typeSound();
			}
			prev = element;
		}, wait);
	});
}

function moveCaretToEnd(el) {
	const range = document.createRange();
	range.selectNodeContents(el);
	range.collapse(false);
	const selection = window.getSelection();
	selection.removeAllRanges();
	selection.addRange(range);
}

// Let the browser handle caret movement, selections, IME and undo.
async function input({ first = "", reply = false, signal, choices = [], hint = "" } = {}) {
	endOutput();
	if (signal?.aborted) return null;
	return new Promise((resolve) => {
		const terminal = document.querySelector(".terminal");
		const field = document.createElement("span");
		field.id = "input";
		field.contentEditable = "true";
		field.setAttribute("role", "textbox");
		field.setAttribute(
			"aria-label",
			reply === "agent" ? "Message Vega" : reply ? "Operator ID" : "Command",
		);
		field.setAttribute("autocapitalize", "off");
		field.setAttribute("autocorrect", "off");
		field.setAttribute("enterkeyhint", "go");
		field.spellcheck = false;
		field.textContent = first;
		if (reply) field.dataset.reply = String(reply);

		const life = new AbortController();
		const options = { signal: life.signal };
		let historyIndex = -1;
		let draft = "";
		const finish = (cancel = false) => {
			if (life.signal.aborted) return;
			life.abort();
			field.contentEditable = "false";
			field.className = "submitted";
			field.removeAttribute("id");
			field.removeAttribute("role");
			field.removeAttribute("aria-label");
			const text = cleanInput(field.textContent);
			// Keep a readable transcript when a numbered reply was used.
			if (choices.length && /^[1-9]$/.test(text) && choices[Number(text) - 1])
				field.textContent = choices[Number(text) - 1];
			if (!cancel && !reply && text) addToHistory(/^ask\s/.test(text) ? "ask" : text);
			if (cancel) field.remove();
			resolve(cancel ? null : text);
		};
		sessionController.signal.addEventListener("abort", () => finish(true), options);
		signal?.addEventListener("abort", () => finish(true), options);

		// Keep the CRT block at the end, show a native caret while editing.
		function updateCaret() {
			const selection = window.getSelection();
			if (!selection.rangeCount || !field.contains(selection.focusNode)) return;
			const tail = selection.getRangeAt(0).cloneRange();
			tail.setEnd(field, field.childNodes.length);
			field.classList.toggle("editing", !selection.isCollapsed || tail.toString().length > 0);
		}
		document.addEventListener("selectionchange", updateCaret, options);
		field.addEventListener(
			"keydown",
			(event) => {
				if (event.isComposing || event.keyCode === 229) return;
				typeSound();
				if (event.key === "Enter") {
					event.preventDefault();
					finish();
				} else if (!reply && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
					event.preventDefault();
					if (!prev.length || (event.key === "ArrowDown" && historyIndex < 0)) return;
					if (historyIndex === -1) draft = field.textContent;
					historyIndex = Math.min(
						prev.length - 1,
						Math.max(-1, historyIndex + (event.key === "ArrowUp" ? 1 : -1)),
					);
					field.textContent = historyIndex === -1 ? draft : prev[historyIndex];
					moveCaretToEnd(field);
					scroll(terminal, true);
				}
			},
			options,
		);
		field.addEventListener(
			"beforeinput",
			(event) => {
				if (event.isComposing) return;
				if (["insertParagraph", "insertLineBreak"].includes(event.inputType)) {
					event.preventDefault();
					finish();
				} else if (event.inputType?.startsWith("format")) {
					event.preventDefault();
				}
			},
			options,
		);
		field.addEventListener(
			"paste",
			(event) => {
				event.preventDefault();
				const text = event.clipboardData.getData("text/plain").replace(/[\r\n]+/g, " ");
				document.execCommand("insertText", false, text);
			},
			options,
		);
		field.addEventListener("drop", (e) => e.preventDefault(), options);
		field.addEventListener(
			"input",
			() => {
				if (!field.textContent && field.firstChild) field.replaceChildren();
				scroll(terminal, true);
			},
			options,
		);
		if (choices.length) {
			const panel = document.createElement("div");
			panel.className = "reply-options";
			panel.setAttribute("role", "group");
			panel.setAttribute("aria-label", "Suggested replies");
			const caption = document.createElement("div");
			caption.className = "reply-caption";
			caption.setAttribute("role", "status");
			caption.textContent =
				hint ||
				(matchMedia("(pointer:coarse)").matches
					? "Tap a line or type a reply"
					: "Type a number or your own reply");
			panel.append(caption);
			choices.forEach((label, index) => {
				const button = document.createElement("button");
				button.type = "button";
				button.textContent = "[" + (index + 1) + "] " + label;
				button.addEventListener(
					"click",
					(event) => {
						event.stopPropagation();
						field.textContent = String(index + 1);
						finish();
					},
					options,
				);
				panel.append(button);
			});
			terminal.append(panel);
			life.signal.addEventListener("abort", () => panel.remove(), { once: true });
		}
		terminal.append(field);
		field.focus();
		moveCaretToEnd(field);
		scroll(terminal, true);
	});
}

// Processes the user input and executes a command
async function parse(input) {
	const mySession = session;
	input = cleanInput(input);

	if (!input) {
		return;
	}
	// Old shortcuts can explain the new entry point without opening a call.
	if (/^(ask|brief)\b/.test(input)) {
		await type("USE AGENT TO OPEN FIELD COMMS. LEVEL 5 REQUIRED.", {
			wait: 10,
			initialWait: 90,
			finalWait: 60,
		});
		return;
	}
	// Only allow words, separated by space
	let matches = String(input).match(/^(\w+)(?:\s((?:\w+(?:\s\w+)*)))?$/);

	if (!matches) {
		throw new Error("MALFORMED QUERY. TYPE help FOR A LIST.");
	}
	let command = matches[1];
	if (!["dino", "fire", "screensaver", "clear", "cowsay"].includes(command)) beginOutput();
	let args = matches[2];

	let naughty = ["fuck", "shit", "die", "ass", "cunt"];
	if (naughty.some((word) => command.includes(word))) {
		throw new Error("LANGUAGE FILTER ENGAGED. THIS INCIDENT WILL BE REPORTED.");
	}

	const interactive = ["dino", "hackerman", "matrix", "fire", "screensaver", "login", "agent"];
	const mode = interactive.includes(command) ? startMode() : null;
	try {
		await execute(command, args, mySession, mode);
	} finally {
		mode?.close();
	}
}

async function execute(command, args, mySession, mode) {
	mode?.signal.addEventListener("abort", skipOutput, { once: true });
	let module;

	// Try to import the command function
	try {
		if (
			![
				"agent",
				"about",
				"clear",
				"contact",
				"contacts",
				"cowsay",
				"cv",
				"dino",
				"dossier",
				"fire",
				"hackerman",
				"hello",
				"help",
				"joke",
				"login",
				"logout",
				"matrix",
				"profile",
				"project",
				"projects",
				"quit",
				"reboot",
				"resume",
				"scan",
				"screensaver",
				"skill",
				"skills",
				"sudo",
				"trace",
				"whois",
			].includes(command)
		)
			throw new TypeError("unknown");
		module = await import(`../commands/${command}/index.mjs`);
	} catch (e) {
		console.error(e);
		// Kinda abusing TypeError to check if the import failed
		if (e instanceof TypeError) {
			e.message = `QUERY NOT RECOGNIZED: ${command}. TYPE help FOR A LIST.`;
		}
		// E.g. syntax error
		else {
			e.message = "QUERY FAULT. THE RECORD MAY BE CORRUPTED.";
		}
		throw e;
	}

	// Try to import and parse any HTML templates that the command module exports
	module.templates?.forEach(async (name) => {
		await loadTemplates(`commands/${command}/${name}.html`);
	});

	// The session may have ended while the module was loading
	if (mySession !== session || mode?.signal.aborted) {
		return;
	}

	// Show any output if the command exports any
	// Commands can export typeOptions to control typing speed
	await type(module.output, module.typeOptions ?? {});
	if (command !== "agent") await pause();

	// Don't run the command when its session died while the
	// output was still being typed
	if (mySession !== session || mode?.signal.aborted) {
		return;
	}

	// Execute the command (default export)
	if (["matrix", "hackerman", "quit", "reboot"].includes(command)) endOutput();
	await module.default?.(args, mode);

	return;
}

function cleanInput(input) {
	return input.toLowerCase().trim();
}

function scroll(el = document.querySelector(".terminal"), force = false) {
	// Stick to the bottom while typing, but leave the view alone
	// when the user has scrolled up to read something
	let nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
	if (force || nearBottom) {
		el.scrollTop = el.scrollHeight;
	}
}

/** Types the given text and asks input */
async function prompt(text, mode) {
	const id = session;
	await type(text);
	if (session !== id || mode.signal.aborted) return null;
	const button = mode.exitButton("CANCEL");
	const value = await input({ reply: true, signal: mode.signal });
	button.remove();
	if (session === id && value !== null) beginOutput();
	return value;
}

export {
	prompt,
	input,
	cleanInput,
	type,
	parse,
	scroll,
	newSession,
	currentSession,
};
