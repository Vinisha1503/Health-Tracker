var express = require("express");
var router = express.Router();
const pool = require("../model/db");

// Show all meals
router.get("/", async function (req, res) {
  try {
    const result = await pool.query(
      "SELECT * FROM healthtracker.diet_entries ORDER BY logged_at DESC"
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading meals");
  }
});

// Add meal
router.post("/add", async function (req, res) {
  const { meal_type, food_name, calories, quantity } = req.body;
  const user_id = req.session?.userId || 1;

  if (!meal_type || !food_name || !calories) {
    return res.status(400).send("Please complete all required meal fields.");
  }

  try {
    await pool.query(
      `INSERT INTO healthtracker.diet_entries
       (user_id, meal_type, food_name, calories, quantity)
       VALUES ($1, $2, $3, $4, $5)`,
      [user_id, meal_type, food_name, calories, quantity || 1]
    );

    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error adding meal");
  }
});

// Add custom food
router.post("/custom-food/add", async function (req, res) {
  const { name, calories, protein_g, carbs_g, fat_g, fibre_g } = req.body;
  const user_id = req.session?.userId || 1;

  if (!name || !calories) {
    return res.status(400).send("Please enter a food name and calories.");
  }

  try {
    await pool.query(
      `INSERT INTO healthtracker.food_items
       (name, calories, protein_g, carbs_g, fat_g, fibre_g, created_by, is_custom)
       VALUES ($1, $2, $3, $4, $5, $6, $7, true)`,
      [
        name,
        calories,
        protein_g || 0,
        carbs_g || 0,
        fat_g || 0,
        fibre_g || 0,
        user_id,
      ]
    );

    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error adding custom food");
  }
});

router.post("/custom-food/add", async function (req, res) {
  const { name, calories, protein_g, carbs_g, fat_g, fibre_g } = req.body;
  const user_id = req.session?.userId || 1;

  try {
    await pool.query(
      `INSERT INTO healthtracker.food_items
       (name, calories, protein_g, carbs_g, fat_g, fibre_g, created_by, is_custom)
       VALUES ($1, $2, $3, $4, $5, $6, $7, true)`,
      [
        name,
        calories,
        protein_g || 0,
        carbs_g || 0,
        fat_g || 0,
        fibre_g || 0,
        user_id,
      ]
    );

    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error adding custom food");
  }
});

module.exports = router;