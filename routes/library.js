// ------------------------------------------------------
// library.js - Exercise Library Routes
// ------------------------------------------------------
// Loads exercise data from the database for the
// exercise library section in the dashboard
//
// Endpoints:
// GET /api/library/exercises     - Get all exercises
// GET /api/library/exercises/:id - Get one exercise
// ------------------------------------------------------

var express = require("express");
var router = express.Router();
const pool = require("../model/db");

// GET /api/library/exercises
// Returns a list of all exercises in the library, with optional search and filters
router.get("/exercises", async function (req, res) {
	try {
		// Build the query dynamically based on which search/filter parameters are provided
		const search = (req.query.search || "").trim().toLowerCase();
		const muscle = req.query.muscle;
		const equipment = req.query.equipment;

		// Stores SQL values and filters
		const values = [];
		const filters = [];

		// If a search term is provided then we match it against the name, muscle group, and equipment fields
		if (search) {
			values.push(`%${search}%`);
			values.push(`%${search}%`);
			values.push(`%${search}%`);
			filters.push(
				`(LOWER(name) LIKE $${values.length - 2} OR LOWER(muscle_group) LIKE $${values.length - 1} OR LOWER(equipment) LIKE $${values.length})`,
			);
		}

		if (muscle) {
			values.push(muscle);
			filters.push(`muscle_group = $${values.length}`);
		}

		if (equipment) {
			values.push(equipment);
			filters.push(`equipment = $${values.length}`);
		}

		// Combine filters into a single WHERE query if any filters were provided otherwise select all
		const whereClause = filters.length
			? `WHERE ${filters.join(" AND ")}`
			: "";
		const query = `SELECT * FROM healthtracker.exercise_library ${whereClause} ORDER BY name ASC`;
		const result = await pool.query(query, values);

		// Return the list of exercises as JSON
		return res.status(200).json(result.rows);
	} catch (error) {
		console.error("Exercise library query error:", error.message);
		return res
			.status(500)
			.json({ error: "Failed to load exercise library." });
	}
});

// GET /api/library/exercises/:id
// Returns the details for a single exercise by its ID
router.get("/exercises/:id", async function (req, res) {
	try {
		const result = await pool.query(
			`SELECT * FROM healthtracker.exercise_library WHERE id = $1`,
			[parseInt(req.params.id, 10)],
		);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: "Exercise not found." });
		}

		return res.status(200).json(result.rows[0]);
	} catch (error) {
		console.error("Exercise library read error:", error.message);
		return res
			.status(500)
			.json({ error: "Failed to load exercise details." }); //
	}
});

module.exports = router;
