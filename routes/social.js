var express = require("express");
var router = express.Router();
const pool = require("../model/db");

// Safety check: Express sometimes returns an array for form fields
// This makes sure we always have a string so the database doesn't break
function getSingleValue(value) {
	return Array.isArray(value) ? value[0] : value;
}

// Middleware to enforce authentication
// Blocks unauthenticated requests to any social routes
// We need this for all social routes to keep data private
function requireLogin(req, res, next) {
	if (!req.session.userId) {
		// Redirects user to the login page if they have no session
		return res.redirect("/login");
	}
	next();
}

// GET /social, to load feed and render the page
router.get("/", requireLogin, async function (req, res) {
	try {
		// Should take the data from the user's database and show on the feed
		const result = await pool.query(
			`SELECT sp.*, u.username
       FROM healthtracker.social_posts sp
       JOIN healthtracker.users u ON sp.user_id = u.id
       WHERE sp.is_public = true
       ORDER BY sp.created_at DESC`,
		);

		// Send posts to the social.pug
		res.render("social", {
			posts: result.rows,
		});
	} catch (err) {
		console.error(err);
		res.status(500).send("Error loading social feed");
	}
});

// POST /social/add
router.post("/add", requireLogin, async function (req, res) {
	const content = getSingleValue(req.body.content);
	const image_url = getSingleValue(req.body.image_url);

	// Content in the post cannot be empty
	if (!content) {
		return res.status(400).send("Post content is required.");
	}

	try {
		// Should send the data from user input into the database
		await pool.query(
			`INSERT INTO healthtracker.social_posts
        (user_id, content, image_url, is_public, created_at)
       VALUES ($1, $2, $3, $4, NOW())`,
			[req.session.userId, content, image_url || null, true],
		);

		// Returns user to the social page
		return res.redirect("/dashboard");
	} catch (err) {
		console.error("Social post error:", err.message);
		return res.status(500).send("Failed to create post");
	}
});

module.exports = router;
