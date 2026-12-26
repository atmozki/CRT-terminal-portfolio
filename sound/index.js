let buttonSound = new Audio("./sound/button.mp3");
let clickSound = new Audio("./sound/click.mp3");

let keys = [
	new Audio("./sound/key1.mp3"),
	new Audio("./sound/key2.mp3"),
	new Audio("./sound/key3.mp3"),
	new Audio("./sound/key4.mp3"),
];

// play() rejects when the browser blocks audio before the first
// user gesture, swallow it instead of spamming the console
function play(audio) {
	if (muted) return;
	let result = audio.play();
	if (result) {
		result.catch(() => {});
	}
}

function button() {
	play(buttonSound);
}
function click() {
	play(clickSound);
}

function typeSound() {
	let i = Math.floor(Math.random() * keys.length);
	keys[i].currentTime = 0;
	play(keys[i]);
}

export { button, click, typeSound };

let muted = false,
	context;
const tracks = [buttonSound, clickSound, ...keys];
function updateSound() {
	const sw = document.getElementById("sound");
	sw.textContent = muted ? "SND OFF" : "SND ON";
	sw.setAttribute("aria-pressed", String(!muted));
	tracks.forEach((track) => (track.muted = muted));
}
function setupSound() {
	const sw = document.getElementById("sound");
	try {
		muted = localStorage.getItem("crtMuted") === "true";
	} catch {}
	updateSound();
	sw.addEventListener("click", (event) => {
		event.stopPropagation();
		muted = !muted;
		updateSound();
		try {
			localStorage.setItem("crtMuted", String(muted));
		} catch {}
		if (muted) {
			tracks.forEach((t) => t.pause());
			context?.suspend()?.catch(() => {});
		} else click();
		document.querySelector("[contenteditable=true]")?.focus({ preventScroll: true });
	});
	const activate = () => {
		if (muted) return;
		try {
			context ??= new AudioContext();
			if (context.state === "suspended") context.resume().catch(() => {});
		} catch {}
	};
	document.addEventListener("pointerdown", activate);
	document.addEventListener("keydown", activate);
}
function bootTone(hz) {
	if (muted || !context || context.state !== "running") return;
	const o = context.createOscillator(),
		g = context.createGain(),
		t = context.currentTime;
	o.frequency.value = hz;
	o.connect(g);
	g.connect(context.destination);
	g.gain.setValueAtTime(0.05, t);
	g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
	o.start();
	o.stop(t + 0.1);
}
export { setupSound, bootTone };
