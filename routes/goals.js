var express = require("express");
var router = express.Router();
const pool = require("../model/db");

// Show all goals
router.get("/", async function (req, res) {
  try {
    const result = await pool.query(
      "SELECT * FROM healthtracker.goals ORDER BY target_date ASC"
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.send("Error loading goals");
  }
});

// Add goal
router.post("/add", async function (req, res) {
  const { user_id, goal_type, target_weight, target_date } = req.body;

  try {
    await pool.query(
      `INSERT INTO healthtracker.goals
       (user_id, goal_type, target_weight, target_date)
       VALUES ($1, $2, $3, $4)`,
      [user_id, goal_type, target_weight, target_date]
    );

    res.send("Goal added");
  } catch (err) {
    console.error(err);
    res.send("Error adding goal");
  }
});

module.exports = router;