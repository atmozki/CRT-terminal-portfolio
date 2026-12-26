import alert from "../../util/alert.js";
import { getScreen, clear, div } from "../../util/screens.js";
import Game from "./game.mjs";

export const stylesheets = ["dino"];

export default async function dino(_, mode) {
	clear();
	const screen = getScreen("dino");
	const container = div(screen, "dino-container");
	const hint = div(screen, "game-hint");
	hint.textContent = matchMedia("(pointer:coarse)").matches ? "TAP TO JUMP" : "SPACE TO JUMP";
	mode.exitButton();
	const game = new Game({
		container,
		async onGameOver(score) {
			await alert(`YOU DIED! \n Score: ${score}`, mode.signal);
			mode.close();
		},
	});
	game.start();
	await mode.done;
	game.life.abort();
	screen.remove();
}
