var express = require("express");
var router = express.Router();
const pool = require("../model/db");

/* GET home page */
router.get("/", function (req, res) {
	res.render("index", { pageTitle: "Health Tracker" });
});

/* GET dashboard */
router.get("/dashboard", async function (req, res) {
	try {
		if (!req.session.userId) {
			return res.redirect("/login");
		}

		const userId = req.session.userId;

		const user = await pool.query(
			`SELECT id, username, real_name, email, height_cm, weight_kg, age
       FROM healthtracker.users
       WHERE id = $1`,
			[userId],
		);

		const exercises = await pool.query(
			`SELECT *
       FROM healthtracker.exercise_entries
       WHERE user_id = $1
       ORDER BY logged_at DESC
       LIMIT 5`,
			[userId],
		);

		const meals = await pool.query(
			`SELECT *
       FROM healthtracker.diet_entries
       WHERE user_id = $1
       ORDER BY logged_at DESC
       LIMIT 5`,
			[userId],
		);

		const caloriesBurned = await pool.query(
			`SELECT COALESCE(SUM(calories_burned), 0) AS total
       FROM healthtracker.exercise_entries
       WHERE user_id = $1`,
			[userId],
		);

		const caloriesConsumed = await pool.query(
			`SELECT COALESCE(SUM(calories), 0) AS total
       FROM healthtracker.diet_entries
       WHERE user_id = $1`,
			[userId],
		);

		const totalSessions = await pool.query(
			`SELECT COUNT(*) AS total
       FROM healthtracker.exercise_entries
       WHERE user_id = $1`,
			[userId],
		);

		const activeGoals = await pool.query(
			`SELECT COUNT(*) AS total
       FROM healthtracker.goals
       WHERE user_id = $1 AND is_met = false`,
			[userId],
		);

		// Also load recent public social posts for the dashboard social panel
		const socialPosts = await pool.query(
			`SELECT sp.*, u.username
       FROM healthtracker.social_posts sp
       JOIN healthtracker.users u ON sp.user_id = u.id
       WHERE sp.is_public = true
       ORDER BY sp.created_at DESC
       LIMIT 20`,
			[],
		);

		res.render("dashboard", {
			pageTitle: "Health Tracker Dashboard",
			user: user.rows[0],
			exercises: exercises.rows,
			meals: meals.rows,
			caloriesBurned: caloriesBurned.rows[0].total,
			caloriesConsumed: caloriesConsumed.rows[0].total,
			totalSessions: totalSessions.rows[0].total,
			activeGoals: activeGoals.rows[0].total,
			posts: socialPosts.rows,
		});
	} catch (err) {
		console.error(err);
		res.redirect("/login");
	}
});

module.exports = router;
