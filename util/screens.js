import { parse, type, input, newSession, currentSession } from "./io.js";
import { setAdmin } from "./clearance.js";

import { bootTone } from "../sound/index.js";
import { seal } from "./seal.js";

export function masthead(
	host,
	title = "ATMOZKI",
	subtitle = "UNIFIED PERSONNEL RECORDS",
	stamp = "DJK-2001",
) {
	const banner = div(host, "station");
	banner.innerHTML = seal;
	const heading = div(banner, "title");
	el("strong", heading).textContent = title;
	el("span", heading).textContent = subtitle;
	const tag = div(banner, "stamp");
	el("i", tag);
	tag.append(stamp);
	return banner;
}
async function boot() {
	const stamp = newSession();
	setAdmin(false);
	clear();
	const term = document.querySelector(".terminal");
	const panel = div(term, "start");
	masthead(panel);
	const log = div(panel, "lines");
	const hint = div(panel, "skip");
	hint.textContent = "[ ANY KEY SKIPS BOOT ]";
	const lines = [
		"NODE 07 // MELBOURNE RELAY",
		"OPERATOR ........ GUEST.ANALYST.7734",
		"CLEARANCE ....... LEVEL 01",
		"1 MATCH FOUND ... SUBJECT #DJK-2001",
	];
	return new Promise((resolve) => {
		let timers = [],
			ended = false;
		function finish(e) {
			if (ended || (e?.target?.closest?.("#controls, #slider") && e.type === "click")) return;
			if (e?.type === "keydown" && (e.ctrlKey || e.altKey || e.metaKey || e.key === "Tab")) return;
			if (stamp === currentSession() && e?.type === "keydown") e.preventDefault();
			const first = e?.type === "keydown" && e.key.length === 1 && e.key !== " " ? e.key : "";
			ended = true;
			timers.forEach(clearTimeout);
			document.removeEventListener("keydown", finish, true);
			document.removeEventListener("click", finish, true);
			if (stamp !== currentSession()) {
				resolve();
				return;
			}
			panel.remove();
			resolve(intro(first));
		}
		document.addEventListener("keydown", finish, true);
		document.addEventListener("click", finish, true);
		lines.forEach((text, i) =>
			timers.push(
				setTimeout(
					() => {
						if (stamp !== currentSession()) {
							finish();
							return;
						}
						div(log).textContent = text;
						bootTone(150 + i * 110);
					},
					40 + i * 320,
				),
			),
		);
		timers.push(
			setTimeout(finish, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1500),
		);
	});
}

async function intro(first = "") {
	const term = document.querySelector(".terminal");
	const banner = div(term, "intro");
	masthead(banner);
	const identity = div(banner, "identity");
	div(identity).textContent = "SUBJECT FILE #DJK-2001 // KURIAKOSE, D.J.";
	div(identity).textContent = "'ATMOZKI' // DATA SCIENTIST // GUEST ACCESS";
	const tip = div(banner, "tip");
	tip.innerHTML = "TYPE <strong>HELP</strong> TO LIST AVAILABLE QUERIES.";
	return main(first);
}

/** Main input terminal, recursively calls itself */
async function main(first = "") {
	const mySession = currentSession();

	let command = await input({ first });
	if (mySession !== currentSession()) return;
	try {
		await parse(command);
	} catch (e) {
		if (e.message && mySession === currentSession()) {
			await type(e.message);
		}
	}

	// This loop belongs to a session that was powered off,
	// the new session runs its own loop
	if (mySession !== currentSession()) return;

	main();
}

function addClasses(el, ...cls) {
	let list = [...cls].filter(Boolean);
	el.classList.add(...list);
}

function getScreen(...cls) {
	let div = document.createElement("div");
	addClasses(div, "fullscreen", ...cls);
	document.querySelector("#crt").appendChild(div);
	return div;
}

function toggleFullscreen(isFullscreen) {
	document.body.classList.toggle("fullscreen", isFullscreen);
}

/** Attempts to load template HTML from the given path and includes them in the <head>. */
async function loadTemplates(path) {
	let txt = await fetch(path).then((res) => res.text());
	let html = new DOMParser().parseFromString(txt, "text/html");
	let templates = html.querySelectorAll("template");

	templates.forEach((template) => {
		document.head.appendChild(template);
	});
}

/** Clones the template and adds it to the container. */
async function addTemplate(id, container, options = {}) {
	let template = document.querySelector(`template#${id}`);
	if (!template) {
		throw Error("Template not found");
	}
	// Clone is the document fragment of the template
	let clone = document.importNode(template.content, true);

	if (template.dataset.type) {
		await type(clone.textContent, options, container);
	} else {
		container.appendChild(clone);
	}

	// We cannot return clone here
	// https://stackoverflow.com/questions/27945721/how-to-clone-and-modify-from-html5-template-tag
	return container.childNodes;
}

/** Creates a new screen and loads the given template into it. */
async function showTemplateScreen(id) {
	let screen = getScreen(id);
	await addTemplate(id, screen);
	return screen;
}

/**
 * Creates an element and adds it to the given container (or terminal screen if undefined).
 * @param {String} type The type of element to create.
 * @param {Element} container The container to add the created element to.
 * @param {String} cls The class to apply to the created element.
 * @param {Object} attrs Extra attributes to set on the element.
 */
function el(type, container = document.querySelector(".terminal"), cls = "", attrs) {
	let el = document.createElement(type);
	addClasses(el, cls);

	container.appendChild(el);

	if (attrs) {
		Object.entries(attrs).forEach(([key, value]) => {
			el.setAttribute(key, value);
		});
	}
	return el;
}

/**
 * Creates a <div> and adds it to the screen.
 * @param {Element} container The container to add the created element to.
 * @param {String} cls The class to apply to the created element.
 */
function div(...args) {
	return el("div", ...args);
}

function clear(screen = document.querySelector(".terminal")) {
	screen.innerHTML = "";
}

export {
	boot,
	intro,
	main,
	clear,
	getScreen,
	toggleFullscreen,
	div,
	el,
	loadTemplates,
	addTemplate,
	showTemplateScreen,
};
