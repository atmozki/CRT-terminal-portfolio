import { getScreen, clear } from "../../util/screens.js";

export const output = "There is no spoon.";

export default async function matrix(_, mode) {
	clear();
	const container = getScreen("matrix");
	const canvas = document.createElement("canvas");
	container.append(canvas);
	const ctx = canvas.getContext("2d");
	const body = getComputedStyle(document.body);
	let ypos = [];
	function resize() {
		canvas.width = container.clientWidth;
		canvas.height = container.clientHeight;
		ypos = Array.from(
			{ length: Math.ceil(canvas.width / 20) },
			(_, i) => (ypos[i] || 0) % Math.max(1, canvas.height),
		);
		ctx.fillStyle = body.getPropertyValue("--bg");
		ctx.fillRect(0, 0, canvas.width, canvas.height);
	}
	function update() {
		ctx.fillStyle = "#0001";
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = body.getPropertyValue("--color");
		ctx.font = "16pt VT323";
		ypos.forEach((y, i) => {
			ctx.fillText(String.fromCharCode(Math.random() * 128), i * 20, y);
			ypos[i] = y > 100 + Math.random() * 10000 ? 0 : y + 20;
		});
	}
	resize();
	const observer = new ResizeObserver(resize);
	observer.observe(container);
	const timer = setInterval(update, 50);
	try {
		await mode.dismissOnInput();
	} finally {
		clearInterval(timer);
		observer.disconnect();
		container.remove();
	}
}
