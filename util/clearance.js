// Tracks who is on the terminal. The login command upgrades the
// operator to administrator, logout and every fresh boot revoke it.

let admin = false;
// Case notes belong to one clearance, never localStorage or command history.
export let caseNotes = null;

function setAdmin(value) {
	admin = value;
	caseNotes = value ? newCase() : null;
}

function isAdmin() {
	return admin;
}

export { setAdmin, isAdmin };

export function newCase() {
	return { calls: 0, step: "start", outcome: null, heard: new Set() };
}
