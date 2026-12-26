import pause from "./pause.js";

async function alert(text, signal) {
	let terminal = document.querySelector(".terminal");
	let access = document.createElement("div");
	access.setAttribute("class", "access-granted");
	access.innerHTML = text;
	terminal.appendChild(access);
	const remove = () => access.remove();
	signal?.addEventListener("abort", remove, { once: true });
	await pause(2);
	signal?.removeEventListener("abort", remove);
	access.remove();
}

export default alert;
