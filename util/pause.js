import { outputSignal } from "./output.js";
export default function pause(seconds = 1) {
	const signal = outputSignal();
	if (signal?.aborted) return Promise.resolve();
	return new Promise((resolve) => {
		function finish() {
			clearTimeout(timer);
			signal?.removeEventListener("abort", finish);
			resolve();
		}
		const timer = setTimeout(finish, 1000 * Number(seconds));
		signal?.addEventListener("abort", finish, { once: true });
	});
}
