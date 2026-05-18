// ------------------------------------------------------
// exercises.js - Exercise Logging Routes
// ------------------------------------------------------
// Handles saving exercise sessions to the database and
// returning exercise history for the logged in user
//
// Endpoints:
// POST /api/exercise/log           - Save a new exercise session
// POST /api/exercise/add           - Classic HTML form version of /log
// GET /api/exercise/history        - Get the user's exercise history
// GET /api/exercise/today          - Get today's exercises only
// GET /api/exercise/weekly-summary - Get totals for the past 7 days
// PUT /api/exercise/:id            - Update an existing entry
// DELETE /api/exercise/:id         - Delete an entry
//
// Cardio vs Strength:
// Cardio exercises use duration/distance
// Strength exercises use sets/reps/weight
// Both are stored in the same table  
// only the relevant fields get values, the rest stay null 
// exercise_category column tells us which type each entry is
// ------------------------------------------------------

var express = require("express");
var router = express.Router();
const pool = require("../model/db");



// Safety check: Express sometimes returns an array for form fields
// This makes sure we always have a string so the database doesn't break
function getSingleValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

// Data cleaning: Converts strings to integers safely
// Returns null instead of NaN to keep the database clean and avoid crashes
function parseInteger(value) {
  const raw = getSingleValue(value);
  if (raw === undefined || raw === null || raw === '') {
    return null;
  }
  const parsed = parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

// Similar to parseInteger but handles decimals (floats)
// Useful for precision data like weights (kg) or distances (km)
function parseFloatValue(value) {
  const raw = getSingleValue(value);
  if (raw === undefined || raw === null || raw === '') {
    return null;
  }
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

// Middleware to enforce authentication
// Blocks unauthenticated requests to any exercise routes
// We need this for all exercise routes to keep data private
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    // 401 = No session = no access
    return res.status(401).json({ error: 'You must be logged in to do that.' });
  }
  // if user is logged in, proceed to the route handler
  next();
}

// POST /api/exercise/log
// Saves a workout session, handles both cardio and strength in one go
// if a field isn't used (like 'sets' for a run), we just save it as null
router.post('/log', requireLogin, async (req, res) => {
// Clean up the incoming data so we don't have to worry about types later
  const activity_type     = getSingleValue(req.body.activity_type);
  const activity_name     = getSingleValue(req.body.activity_name);
  const exercise_category = getSingleValue(req.body.exercise_category);
  const duration_mins     = parseInteger(req.body.duration_mins);
  const distance_km       = parseFloatValue(req.body.distance_km);
  const sets              = parseInteger(req.body.sets);
  const reps              = parseInteger(req.body.reps);
  const weight_kg_used    = parseFloatValue(req.body.weight_kg_used);
  const calories_burned   = parseInteger(req.body.calories_burned);
  const rpe               = parseInteger(req.body.rpe);
  const notes             = getSingleValue(req.body.notes);
  const exercise_id       = parseInteger(req.body.exercise_id);
  const routine_id        = parseInteger(req.body.routine_id);
  const exercise_date     = getSingleValue(req.body.exercise_date);

  // If exercise_category wasn't sent, try to guess it from the other fields
  // If there are sets/reps/weights, it's definitely strength training otherwise cardio
  const category  = exercise_category || (sets || reps || weight_kg_used ? 'strength' : 'cardio');

  // Use the date the user entered for this exercise, otherwise let the database default to the current timestamp
  const logged_at = exercise_date ? new Date(exercise_date) : null;

  // All 3 of these are required - reject the request if any are missing
  if (!activity_type || !activity_name || !category) {
    return res.status(400).json({
      error: 'Activity type, name and category (cardio/strength) are required.'
    });
  }

  // Extra validation - makes sure the category is either 'cardio' or 'strength'
  if (!['cardio', 'strength'].includes(category)) {
    return res.status(400).json({
      error: "Exercise category must be 'cardio' or 'strength'."
    });
  }

  try {
    // Send all the cleaned data to the database, letting unused fields be null
    // The database schema allows nulls for fields that don't apply to the exercise type
    // This way we can keep cardio and strength exercises in the same table without confusion
    const result = await pool.query(
      `INSERT INTO healthtracker.exercise_entries
         (user_id, activity_type, activity_name, exercise_category,
          duration_mins, distance_km, sets, reps, weight_kg_used, calories_burned,
          rpe, notes, exercise_id, routine_id, logged_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING *`,
      [
        req.session.userId,
        activity_type,
        activity_name,
        category,
        duration_mins   || null,
        distance_km     || null,
        sets            || null,
        reps            || null,
        weight_kg_used  || null,
        calories_burned || null,
        rpe             || null,
        notes           || null,
        exercise_id     || null,
        routine_id      || null,
        logged_at       || null
      ]
    );

    const newEntry = result.rows[0];

    // 201 = success - send the new entry back so the UI can show it right away
    return res.status(201).json({
      message: 'Exercise logged successfully!',
      entry: newEntry
    });

  } catch (error) {
    console.error('Exercise log error:', error.message);
    return res.status(500).json({ error: 'Failed to save exercise. Please try again.' });
  }
});

// POST /api/exercise/add
// This is for the classic HTML forms - It’s basically the same as /log,
// but it redirects the browser to the dashboard instead of sending back JSON
router.post('/add', requireLogin, async (req, res) => {
  const activity_type     = getSingleValue(req.body.activity_type);
  const activity_name     = getSingleValue(req.body.activity_name);
  const exercise_category = getSingleValue(req.body.exercise_category);
  const duration_mins     = parseInteger(req.body.duration_mins);
  const distance_km       = parseFloatValue(req.body.distance_km);
  const sets              = parseInteger(req.body.sets);
  const reps              = parseInteger(req.body.reps);
  const weight_kg_used    = parseFloatValue(req.body.weight_kg_used);
  const calories_burned   = parseInteger(req.body.calories_burned);
  const rpe               = parseInteger(req.body.rpe);
  const notes             = getSingleValue(req.body.notes);
  const exercise_id       = parseInteger(req.body.exercise_id);
  const routine_id        = parseInteger(req.body.routine_id);
  const exercise_date     = getSingleValue(req.body.exercise_date);

  const category  = exercise_category || (sets || reps || weight_kg_used ? 'strength' : 'cardio');
  const logged_at = exercise_date ? new Date(exercise_date) : null;

  if (!activity_type || !activity_name) {
    return res.status(400).send('Activity type and name are required.');
  }

  if (!['cardio', 'strength'].includes(category)) {
    return res.status(400).send("Exercise category must be 'cardio' or 'strength'.");
  }

  try {
    await pool.query(
      `INSERT INTO healthtracker.exercise_entries
         (user_id, activity_type, activity_name, exercise_category,
          duration_mins, distance_km, sets, reps, weight_kg_used,
          calories_burned, rpe, notes, exercise_id, routine_id, logged_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        req.session.userId,
        activity_type,
        activity_name,
        category,
        duration_mins   || null,
        distance_km     || null,
        sets            || null,
        reps            || null,
        weight_kg_used  || null,
        calories_burned || null,
        rpe             || null,
        notes           || null,
        exercise_id     || null,
        routine_id      || null,
        logged_at       || null
      ]
    );

    // Redirect back to the dashboard after a successful form submission
    return res.redirect('/dashboard');

  } catch (error) {
    console.error('Exercise add form error:', error.message);
    return res.status(500).send('Failed to save exercise. Please try again.');
  }
});

// GET /api/exercise/history
// Fetches the user's past workouts, displays newest ones first
// Defaults to 50 results
router.get('/history', requireLogin, async (req, res) => {
  const limit = parseInt(req.query.limit) || 50;

  try {
    const result = await pool.query(
      `SELECT * FROM healthtracker.exercise_entries
       WHERE user_id = $1
       ORDER BY logged_at DESC
       LIMIT $2`,
      [req.session.userId, limit]
    );

    return res.status(200).json({ entries: result.rows });

  } catch (error) {
    console.error('Exercise history error:', error.message);
    return res.status(500).json({ error: 'Failed to load exercise history.' });
  }
});

// GET /api/exercise/today
// Fetches the user's entries logged on the current date
router.get('/today', requireLogin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM healthtracker.exercise_entries
       WHERE user_id = $1
         AND DATE(logged_at) = CURRENT_DATE
       ORDER BY logged_at DESC`,
      [req.session.userId]
    );

    return res.status(200).json({ entries: result.rows });

  } catch (error) {
    console.error('Today exercise error:', error.message);
    return res.status(500).json({ error: 'Failed to load today\'s exercises.' });
  }
});

// GET /api/exercise/weekly-summary
// Fetches and calculates stats for the last 7 days 
// We use COALESCE so the dashboard shows "0" instead 
// of blank/null if the user hasn't tracked anything this week
router.get('/weekly-summary', requireLogin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         COUNT(*) AS total_sessions,
         COALESCE(SUM(calories_burned), 0) AS total_calories_burned,
         COALESCE(SUM(duration_mins), 0)   AS total_minutes
       FROM healthtracker.exercise_entries
       WHERE user_id = $1
         AND logged_at >= NOW() - INTERVAL '7 days'`,
      [req.session.userId]
    );

    return res.status(200).json({ summary: result.rows[0] });

  } catch (error) {
    console.error('Weekly summary error:', error.message);
    return res.status(500).json({ error: 'Failed to load weekly summary.' });
  }
});

// PUT /api/exercise/:id
// Updates an existing exercise entry
// Validates ownership of the entry before applying change
router.put('/:id', requireLogin, async (req, res) => {
  const entryId = req.params.id;
  const {
    activity_type,
    activity_name,
    exercise_category,
    duration_mins,
    distance_km,
    sets,
    reps,
    weight_kg_used,
    calories_burned
  } = req.body;

  try {
    // Look up the entry first so we can verify ownership before updating
    const checkResult = await pool.query(
      'SELECT user_id FROM healthtracker.exercise_entries WHERE id = $1',
      [entryId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found.' });
    }

    // 403 = Forbidden - Permission check: compare the owner ID with the session ID
    if (checkResult.rows[0].user_id !== req.session.userId) {
      return res.status(403).json({ error: 'You can only edit your own entries.' });
    }

    const result = await pool.query(
      `UPDATE healthtracker.exercise_entries
       SET activity_type = $1,
           activity_name = $2,
           exercise_category = $3,
           duration_mins = $4,
           distance_km = $5,
           sets = $6,
           reps = $7,
           weight_kg_used = $8,
           calories_burned = $9
       WHERE id = $10
       RETURNING *`,
      [
        activity_type,
        activity_name,
        exercise_category,
        duration_mins  || null,
        distance_km    || null,
        sets           || null,
        reps           || null,
        weight_kg_used || null,
        calories_burned,
        entryId
      ]
    );

    return res.status(200).json({
      message: 'Exercise entry updated successfully!',
      entry: result.rows[0]
    });

  } catch (error) {
    console.error('Exercise update error:', error.message);
    return res.status(500).json({ error: 'Failed to update exercise entry.' });
  }
});

// DELETE /api/exercise/:id
// Removes a log, e use the same ownership check as the PUT route 
// This makes sure users can't delete someone else's data by mistake
router.delete('/:id', requireLogin, async (req, res) => {
  const entryId = req.params.id;

  try {
    // Check the entry exists and belongs to this user before deleting
    const checkResult = await pool.query(
      'SELECT user_id FROM healthtracker.exercise_entries WHERE id = $1',
      [entryId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Entry not found.' });
    }

    if (checkResult.rows[0].user_id !== req.session.userId) {
      return res.status(403).json({ error: 'You can only delete your own entries.' });
    }

    await pool.query('DELETE FROM healthtracker.exercise_entries WHERE id = $1', [entryId]);

    return res.status(200).json({ message: 'Exercise entry deleted successfully!' });

  } catch (error) {
    console.error('Exercise delete error:', error.message);
    return res.status(500).json({ error: 'Failed to delete exercise entry.' });
  }
});

module.exports = router;