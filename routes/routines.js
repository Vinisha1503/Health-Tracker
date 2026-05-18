// ------------------------------------------------------
// routines.js - Workout Routines API Routes
// ------------------------------------------------------
// Handles user workout routines, including creation,
// listing, routine details, and workout logging.
//
// ENDPOINTS:
// GET  /api/routines/list    - List private + public routines
// GET  /api/routines/:id     - Get details for a single routine
// POST /api/routines         - Create a new workout routine
// POST /api/routines/workout - Log a completed routine workout
// ------------------------------------------------------

var express = require("express");
var router = express.Router();
const pool = require("../model/db");

// Helper function to turn values into integers, treating empty strings as null
function normalizeInteger(value) {
	const raw = Array.isArray(value) ? value[0] : value;
	if (raw === undefined || raw === null || raw === "") {
		return null;
	}
	const parsed = parseInt(raw, 10);
	return Number.isFinite(parsed) ? parsed : null;
}

// Same as normalizeInteger but for floats like distance (km) or weight (kg)
function normalizeFloat(value) {
	const raw = Array.isArray(value) ? value[0] : value;
	if (raw === undefined || raw === null || raw === "") {
		return null;
	}
	const parsed = parseFloat(raw);
	return Number.isFinite(parsed) ? parsed : null;
}

// Fetches the logged in user's ID from the session
// Falls back to 1 during development if no session exists
function getCurrentUserId(req) {
	return req.session?.userId || 1;
}

// Middleware to protect routes that require login - checks for a user ID in the session
function requireLogin(req, res, next) {
	if (!req.session?.userId) {
		return res
			.status(401)
			.json({ error: "You must be logged in to access routines." });
	}
	next();
}

// GET /api/routines/list
// Fetches all routines the user can see - their own private ones and any public ones
// LEFT JOIN counts how many exercises each routine has without filtering routines out
// ORDER BY is_public ASC puts the user's private routines first
router.get("/list", async function (req, res) {
	try {
		const userId = getCurrentUserId(req);
		const result = await pool.query(
			`SELECT r.id,
              r.name,
              r.description,
              r.difficulty,
              r.estimated_time,
              r.is_public,
              COUNT(re.id) AS exercise_count
       FROM healthtracker.workout_routines r
       LEFT JOIN healthtracker.routine_exercises re ON r.id = re.routine_id
       WHERE r.user_id = $1 OR r.is_public = TRUE
       GROUP BY r.id
       ORDER BY r.is_public ASC, r.created_at DESC`,
			[userId],
		);

		return res.status(200).json(result.rows);
	} catch (error) {
		console.error("Routine list error:", error.message);
		return res
			.status(500)
			.json({ error: "Failed to load workout routines." });
	}
});

// GET /api/routines/:id
// Fetches a single routine and all its exercises in one go
// The LEFT JOIN pulls exercise details from the library so we get names and instructions
router.get("/:id", async function (req, res) {
	try {
		const routineId = parseInt(req.params.id, 10);
		const routineResult = await pool.query(
			`SELECT * FROM healthtracker.workout_routines WHERE id = $1`,
			[routineId],
		);

		if (routineResult.rows.length === 0) {
			return res
				.status(404)
				.json({ error: "Workout routine not found." });
		}

		// Fetch the exercises for this routine, ordered by their saved position
		const exercisesResult = await pool.query(
			`SELECT re.*, el.name AS exercise_name, el.muscle_group, el.equipment, el.instructions
       FROM healthtracker.routine_exercises re
       LEFT JOIN healthtracker.exercise_library el ON re.exercise_id = el.id
       WHERE re.routine_id = $1
       ORDER BY re.order_position ASC`,
			[routineId],
		);

		return res.status(200).json({
			routine: routineResult.rows[0],
			exercises: exercisesResult.rows,
		});
	} catch (error) {
		console.error("Routine detail error:", error.message);
		return res
			.status(500)
			.json({ error: "Failed to load routine details." });
	}
});

// POST /api/routines
// Creates a new routine and saves all its exercises in one go
// Use BEGIN and COMMIT so if any exercise fails to save, the whole routine creation then rolls back
// This keeps the database clean and prevents half saved routines with missing exercises
router.post("/", requireLogin, async function (req, res) {
	try {
		const userId = getCurrentUserId(req);
		const {
			name,
			description,
			difficulty,
			estimated_time,
			is_public,
			exercises,
		} = req.body;

		if (!name || !Array.isArray(exercises)) {
			return res
				.status(400)
				.json({
					error: "Routine name and exercise list are required.",
				});
		}

		// Get the user from the pool so we can run the routine and exercises inserts
		const client = await pool.connect();

		try {
			await client.query("BEGIN");

			// Save the routine header first so we have an ID to attach exercises to
			const createRoutineResult = await client.query(
				`INSERT INTO healthtracker.workout_routines
           (user_id, name, description, difficulty, estimated_time, is_public)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
				[
					userId,
					name,
					description || null,
					difficulty || "intermediate",
					estimated_time || null,
					!!is_public,
				],
			);

			const routineId = createRoutineResult.rows[0].id;

			// Variable to avoid repeating the same SQL for each exercise
			// We normalize and validate each exercise's data before saving
			const insertExerciseSql = `INSERT INTO healthtracker.routine_exercises
            (routine_id, exercise_id, custom_exercise, sets, reps, rest_seconds, notes, order_position)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`;

			for (let index = 0; index < exercises.length; index++) {
				const exercise = exercises[index];
				const exerciseId = normalizeInteger(exercise.exercise_id);
				const customExercise = exercise.custom_exercise || null;
				const restSeconds =
					normalizeInteger(exercise.rest_seconds) || 90;
				let sets = normalizeInteger(exercise.sets) || 1;
				let reps = exercise.reps ? String(exercise.reps).trim() : "1";
				let notes = exercise.notes || null;

				// Cardio exercises don't use sets/reps, so we pack their data into the notes
				// field as JSON instead and set sets/reps to placeholder values
				if (
					exercise.duration_mins ||
					exercise.distance_km ||
					exercise.calories_burned
				) {
					notes = JSON.stringify({
						duration_mins: normalizeInteger(exercise.duration_mins),
						distance_km: normalizeFloat(exercise.distance_km),
						calories_burned: normalizeInteger(
							exercise.calories_burned,
						),
					});

					sets = 1;
					reps = "1";
				}

				await client.query(insertExerciseSql, [
					routineId,
					exerciseId,
					customExercise,
					sets,
					reps,
					restSeconds,
					notes,
					index + 1,
				]);
			}

			await client.query("COMMIT");

			// 201 = Created - send the saved routine back so the UI can use it right away
			return res.status(201).json({
				message: "Routine saved successfully!",
				routine: createRoutineResult.rows[0],
			});
		} catch (saveError) {
			// Rollback the transaction if something went wrong mid insert, undo everything so nothing is half saved
			await client.query("ROLLBACK");
			console.error("Routine save error:", saveError.message);
			return res
				.status(500)
				.json({ error: "Failed to save workout routine." });
		} finally {
			// Always release the client back to the pool, whether we succeeded or failed to avoid leaks
			client.release();
		}
	} catch (error) {
		console.error("Routine create error:", error.message);
		return res.status(500).json({ error: "Could not create routine." });
	}
});

// POST /api/routines/workout
// Takes a completed routine workout and logs each exercise into the user's exercise history
router.post("/workout", requireLogin, async function (req, res) {
	try {
		const userId = getCurrentUserId(req);
		const { routine_id, exercises } = req.body;

		if (!Array.isArray(exercises) || exercises.length === 0) {
			return res
				.status(400)
				.json({ error: "Exercise list is required." });
		}

		const client = await pool.connect();

		try {
			await client.query("BEGIN");

			for (const exercise of exercises) {
				// Map the display type ('Cardio'/'Strength') to the database category ('cardio'/'strength')
				const exerciseCategory =
					exercise.activity_type === "Cardio" ? "cardio" : "strength";

				// Use the timestamp from the client if provided, otherwise default to db timestamp
				const loggedAt = exercise.logged_at
					? new Date(exercise.logged_at)
					: new Date();
				const durationMins = normalizeInteger(exercise.duration_mins);
				const distanceKm = normalizeFloat(exercise.distance_km);
				const caloriesBurned = normalizeInteger(
					exercise.calories_burned,
				);
				const sets = normalizeInteger(exercise.sets);
				const reps = normalizeInteger(exercise.reps);
				const routineIdValue = normalizeInteger(routine_id);

				await client.query(
					`INSERT INTO healthtracker.exercise_entries
           (user_id, activity_type, activity_name, exercise_category, duration_mins, distance_km, calories_burned, sets, reps, notes, routine_id, logged_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
					[
						userId,
						exercise.activity_type,
						exercise.exercise_name,
						exerciseCategory,
						durationMins,
						distanceKm,
						caloriesBurned,
						sets,
						reps,
						exercise.notes || null,
						routineIdValue,
						loggedAt,
					],
				);
			}

			await client.query("COMMIT");

			return res.status(201).json({
				message: `Successfully logged ${exercises.length} exercises!`,
				exercise_count: exercises.length,
			});
		} catch (saveError) {
			await client.query("ROLLBACK");
			console.error("Workout save error:", saveError.message);
			return res.status(500).json({ error: "Failed to save workout." });
		} finally {
			client.release();
		}
	} catch (error) {
		console.error("Workout log error:", error.message);
		return res.status(500).json({ error: "Could not log workout." });
	}
});

module.exports = router;
