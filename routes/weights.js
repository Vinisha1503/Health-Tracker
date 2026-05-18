var express = require("express");
var router = express.Router();
const pool = require("../model/db");

// Show all weight logs
router.get("/", async function (req, res) {
  try {
    const result = await pool.query(
      "SELECT * FROM healthtracker.weights ORDER BY log_date DESC"
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.send("Error loading weights");
  }
});

// Add weight log
router.post("/add", async function (req, res) {
  const { user_id, weight } = req.body;

  try {
    await pool.query(
      `INSERT INTO healthtracker.weights
       (user_id, weight)
       VALUES ($1, $2)`,
      [user_id, weight]
    );

    await pool.query(
      `UPDATE healthtracker.users
       SET current_weight = $1
       WHERE id = $2`,
      [weight, user_id]
    );

    res.send("Weight added");
  } catch (err) {
    console.error(err);
    res.send("Error adding weight");
  }
});

module.exports = router;