// The operator needs two facts, in either order, before giving an order.
const choices = {
	start: [
		["file", "Pull the file"],
		["wren", "Identify Wren"],
	],
	file: [
		["hand", "Check her hand"],
		["speak", "Talk to her"],
	],
	wren: [
		["signature", "Check the signature"],
		["date", "Check the date"],
	],
	decision: [
		["hold", "Hold it"],
		["verify", "Verify first"],
		["send", "Send it"],
	],
};
const leads = {
	file: [
		"Page six. It says I identified the body in Melbourne. I was in Perth that week.",
		"Wren lost a finger years ago. I can check her hand or speak to her. Your call.",
	],
	wren: [
		"She's taken off her gloves. Missing little finger, left hand. It's Wren. I'd stake my job on it.",
		"You've got her death report. Which detail should we check?",
	],
	hand: "There. Left little finger missing at the knuckle. It's her. Someone put my name on a false report.",
	speak: "She just called me Rook. Only Wren knew that name. We played chess every Thursday.",
	signature:
		"That's my signature. Even the coffee stain matches my travel claim. Somebody copied it.",
	date: "March 14. The report puts me at the morgue in Melbourne. I was in Perth that day.",
};
const order = "HQ wants her location. Same desk that filed the false report. What do I tell them?";
const endings = {
	hold: {
		label: "SIGHTING WITHHELD",
		lines: [
			"Holding it. Wren's coming over. Hang on.",
			"She just handed me a second death certificate. My name. Tomorrow's date. I'm going dark. Vega out.",
		],
	},
	verify: {
		label: "COVER CONFIRMED",
		lines: [
			"Duty officer found the original. Wren signed the request herself.",
			"She staged her death to get away from someone at HQ. Her location stays with us. Vega out.",
		],
	},
	send: {
		label: "CHANNEL COMPROMISED",
		lines: [
			"Sent. Wait. HQ acknowledged the sighting three minutes before I filed it.",
			"Someone's already reporting under my name. I'm cutting the line. Vega out.",
		],
	},
};

export const options = (notes) => choices[notes.step] ?? [];
export const result = (notes) => endings[notes.outcome];

export function hail(notes) {
	if (notes.calls++ === 0)
		return [
			"Station, Vega. I'm at Flinders Street. My old source Wren is sitting across the café.",
			"I gave her eulogy in March. Where do we start?",
		];
	return [
		{
			start:
				"Vega back on seven. A source we buried in March is here at Flinders Street. Where do we start?",
			file: "Back on seven. My name's on a report I never signed. I need to be sure it's Wren. How do we check?",
			wren: "Back on seven. It's Wren. Pull up her death report. What should we check?",
			decision:
				"Back on seven. Wren's alive and the report was forged. HQ is waiting for her location. Your orders?",
		}[notes.step],
	];
}

function advance(notes, action) {
	if (notes.step === "decision") {
		notes.outcome = action;
		notes.step = "closed";
		return endings[action].lines;
	}
	if (notes.step === "start") {
		notes.step = action;
		return leads[action];
	}
	notes.step = "decision";
	return [leads[action], order];
}

const guidance = {
	start: "Choose which lead Vega checks first.",
	file: "Choose how Vega should identify Wren.",
	wren: "Choose a detail in the death report.",
	decision: "Vega needs a direct order. Choose one below.",
};

// Unrecognized or repeated requests get a temporary hint, never a recycled briefing.
function hint(notes, message = guidance[notes.step]) {
	return { hint: message, lines: [] };
}
export function respond(notes, message) {
	const q = message
		.toLowerCase()
		.replace(/[’']/g, "")
		.replace(/[^a-z0-9]+/g, " ")
		.trim();
	const has = (re) => re.test(q);
	const { step } = notes;
	const ready = step === "decision";
	const take = (action) => ({ lines: advance(notes, action) });
	const answers = options(notes);
	const chosen = answers.find(([, label], i) => q === String(i + 1) || q === label.toLowerCase());
	if (chosen && !message.includes("?")) return take(chosen[0]);
	function say(text) {
		if (notes.heard.has(text)) return hint(notes, "Already covered. " + guidance[step]);
		notes.heard.add(text);
		return { lines: [text] };
	}
	if (has(/^(help|options|commands|what can i (say|ask|do))$/))
		return hint(notes, "Select a line, send its number, or type a question.");
	if (
		has(
			/\b(brief|briefing|recap|sitrep|status|mission|objective|assignment|what happened$|whats going on|what do you need|what now|what next)\b/,
		)
	)
		return say(
			{
				start:
					"Wren is officially dead. Either I've mistaken a stranger for her or someone falsified the record.",
				file: "The death report is wrong. The woman by the window could still be a stranger. Wren lost her left little finger.",
				wren: "I'm sure it's Wren. I need to know how she ended up in the death register.",
				decision: "The same desk that falsified the file wants her location. I need your decision.",
			}[step],
		);
	if (
		has(
			/\b(who are you|your name|your callsign|tell me about yourself|who is vega|who do you work for)\b/,
		)
	)
		return say(
			"Vega. Case officer, Melbourne station. Wren was my source for six years. I gave the eulogy.",
		);
	if (has(/\b(are you real|are you a bot|are you ai|real agent|really cia)\b/))
		return say(
			"This is a fictional station exercise. Vega is a scripted character. No one outside this terminal receives your replies.",
		);
	if (has(/\b(how are you|are you (ok|okay|safe|alright)|how do you feel|you good)\b/))
		return say(
			"My coffee's gone cold and I've forgotten how much sugar I put in it. Otherwise I'm fine.",
		);
	if (has(/\b(who am i|my role|my job|who do you think i am)\b/))
		return say(
			"You're the duty analyst on seven. You've got the record. I've got eyes on the room.",
		);
	if (
		has(
			/\b(where are you|where is (she|wren)|your location|describe the scene|look around|surroundings|anyone else)\b/,
		)
	)
		return say(
			"Flinders Street, under the clocks. Two railway staff, a man folding a paper and Wren by the window. The man hasn't turned a page.",
		);
	if (has(/\b(man|paper|newspaper|watching|followed|tail)\b/))
		return say(
			"He's finally turned the page. Racing results. I won't put him in the report on that alone.",
		);
	if (has(/\b(dennis|atmozki|portfolio|projects|skills|github|linkedin|who built this)\b/)) {
		if (has(/\b(projects|built|portfolio)\b/))
			return say(
				"Dennis built this terminal. His other files include Melbourne on Foot and Personality Predictor. End the call and run PROJECTS for the full record.",
			);
		if (has(/\b(skills|python|sql)\b/))
			return say(
				"Python, SQL, dbt and machine learning. Run SKILLS after we sign off for the full assessment.",
			);
		if (has(/\b(contact|email|github|linkedin|hire)\b/))
			return say(
				"His public address is dennisjojok@gmail.com. GitHub handle, atmozki. Run CONTACTS once we're off the air.",
			);
		return say(
			"Dennis Jojo Kuriakose. Data scientist in Melbourne. That's the personnel file. This call concerns Wren.",
		);
	}
	if (
		has(
			/\b(who is (she|wren)|whos (she|wren)|tell me about (her|wren)|her name|your source|what did she do)\b/,
		)
	)
		return say(
			"Wren was a translator. She caught a single changed word in a cable and saved three lives. We buried an empty coffin in March.",
		);
	if (
		has(
			/\b(what do you think|what would you do|recommend|can we trust|should (i|we)|your (opinion|call|assessment))\b/,
		)
	)
		return say(
			ready
				? "I'd check with the duty officer. He can read the paper original without giving up her location."
				: "I want a positive ID and a second look at her death report before we tell anyone.",
		);
	if (has(/\b(how did (she|wren) die|what happened to (her|wren))\b/))
		return say("Officially, a house fire. Her family never saw the body.");

	const talk = has(/\b(talk|approach|speak|ask her|confront|contact her)\b/);
	const identity =
		talk ||
		has(
			/\b(hand|finger|gloves|identify|identity|look|are you sure|how do you know|recognize|recognise|prove|confirm|woman|really her|really wren|check her|wren|positive id|check id)\b/,
		);
	const file = has(
		/\b(file|report|dossier|signature|signed|death|certificate|record|forged|forgery|paperwork|documents|date|time)\b/,
	);
	const proceed = has(
		/^(go on|continue|next|yes|affirmative|do it|copy|copy that|roger|im here|i hear you|loud and clear|proceed|go ahead|okay|ok|sure|yeah|yep|carry on|tell me more|go for it)$/,
	);
	if (ready) {
		const hold = has(
			/\b(hold|wait|withhold|protect her|keep quiet|stay put|stand down|keep it|holding|dont (send|report|tell)|do not (send|report|tell))\b/,
		);
		const verify = has(
			/\b(verify|check|independent|duty officer|double check|second opinion|verifying)\b/,
		);
		const send = has(
			/\b(send|submit|transmit|report it|tell hq|inform|notify|call it in|file it|sending)\b/,
		);
		const question =
			message.includes("?") ||
			has(
				/\b(what|why|who|where|when|how|if|should|would|could|can|suppose|risk|risks|hypothetically)\b/,
			);
		if (question) {
			if (hold)
				return say(
					"Holding buys her time. The desk will know I ignored the request. I can live with that.",
				);
			if (verify)
				return say(
					"The duty officer can check the original. It'll take ten minutes. She could be gone by then.",
				);
			if (send)
				return say(
					"Whoever forged my signature could get her location. Once it's out, I can't take it back.",
				);
		} else if (
			!has(
				/\b(or|maybe|unsure|never|not sure|dont (verify|check|hold)|do not (verify|check|hold))\b/,
			)
		) {
			if (hold && !verify && (!send || has(/\b(dont|do not) (send|report|tell)\b/)))
				return take("hold");
			if (verify && !send && !hold) return take("verify");
			if (send && !verify && !hold && !has(/\b(no|not|dont)\b/)) return take("send");
		}
		if (has(/\b(hq|headquarters|langley|desk)\b/))
			return say(
				"The request came from records. I know which desk, but I don't know who was on duty.",
			);
		if (proceed || hold || send || verify) return hint(notes);
	} else {
		if (has(/\b(dont|do not|negative|stop|no|wait)\b/)) return hint(notes);
		if (step === "start") {
			if (file || proceed) return take("file");
			if (identity || q === "verify" || q === "id") return take("wren");
		} else if (step === "file" && (identity || proceed || q === "verify")) {
			return take(talk ? "speak" : "hand");
		} else if (step === "wren" && (file || proceed)) {
			return take(has(/\b(date|time|when)\b/) ? "date" : "signature");
		}
	}
	if (file && (ready || step === "file"))
		return say(
			"My travel receipt puts me in Perth on March 14. I couldn't have identified a body in Melbourne that day.",
		);
	if (identity && (ready || step === "wren"))
		return say(
			"She left a white knight beside my cup. We played chess every Thursday. That was how she'd concede.",
		);
	if (has(/\b(hello|hey|hi|vega|reading me|hear me)\b/))
		return say("Loud and clear, Station. I'm listening.");
	return hint(notes);
}
