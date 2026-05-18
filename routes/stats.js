var express = require("express");
var router = express.Router();
const pool = require("../model/db");

// Middleware to enforce authentication
// Blocks unauthenticated requests to any exercise routes
// We need this for all exercise routes to keep data private
function requireLogin(req, res, next) {
	if (!req.session.userId) {
		// 401 = No session = no access
		return res
			.status(401)
			.json({ error: "You must be logged in to do that." });
	}
	// if user is logged in, proceed to the route handler
	next();
}

// GET /stats and GET /stats/data
// Fetches the user's meal calorie and BMI stats
router.get(["/", "/data"], requireLogin, async (req, res) => {
	try {
		const totalCaloriesQuery = `SELECT 
    	logged_at::DATE AS log_date, 
		SUM(calories) AS total_calories FROM 
		healthtracker.diet_entries WHERE 
		user_id = $1 
		GROUP BY log_date ORDER BY log_date;`;

		const BMIQuery = `SELECT 
		id,
		username,
		height_cm,
		weight_kg,
		ROUND(weight_kg / ((height_cm / 100) * (height_cm / 100)), 2) AS calculated_bmi
		FROM healthtracker.users
		WHERE height_cm IS NOT NULL 
		AND weight_kg IS NOT NULL AND height_cm > 0 AND id = $1;`;

		const totalCaloriesResult = await pool.query(totalCaloriesQuery, [
			req.session.userId,
		]);
		const BMIResult = await pool.query(BMIQuery, [req.session.userId]);

		// Return the list of exercises as JSON
		return res
			.status(200)
			.json({ entries: totalCaloriesResult.rows, bmi: BMIResult.rows });
	} catch (error) {
		console.error("diet entires query error:", error.message);
		return res.status(500).json({ error: "Failed to fetch data." });
	}
});

module.exports = router;
