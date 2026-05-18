/******************************************************************************
 * Title: Hashing module
 * Desc: exports some password hashing and validation related functions
 * last updated: 28/04/2026
 *****************************************************************************/
const crypto = require("crypto");

// Func that returns a hash of the input
const hash = (plain_text) => {
	var hash_SHA256 = crypto
		.createHash("sha256")
		.update(plain_text)
		.digest("hex");
	return hash_SHA256;
};

// Func that returns hashed password object
const hashPassword = (plain_text) => {
	// Generate a random salt (16 bytes)
	const salt = crypto.randomBytes(16).toString("hex");

	// Using scrypt for password hashing (recommended)
	const hash = crypto.scryptSync(plain_text, salt, 64).toString("hex");

	// Return both salt and hash for storage
	return { salt, hash };
};

// Function to verify a password, returns bool
function verifyPassword(password, salt, hash) {
	const hashedPassword = crypto
		.scryptSync(password, salt, 64)
		.toString("hex");
	return hashedPassword === hash;
}

module.exports = { hash, hashPassword, verifyPassword };
