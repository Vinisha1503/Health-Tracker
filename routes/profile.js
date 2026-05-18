var express = require("express");
var router = express.Router();
const pool = require("../model/db");
const hasher = require("../modules/hasher");

// Show profile page
router.get("/", async function (req, res) {
  const userId = req.session?.userId || 1;

  try {
    const result = await pool.query(
      `SELECT id, username, real_name, email, height_cm, weight_kg, age
       FROM healthtracker.users
       WHERE id = $1`,
      [userId]
    );

    res.render("profile", {
      pageTitle: "Health Tracker — Profile",
      user: result.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.render("profile", {
      pageTitle: "Health Tracker — Profile",
      user: null,
      error: "Could not load profile.",
    });
  }
});

// Update profile details
router.post("/edit", async function (req, res) {
  const userId = req.session?.userId || 1;
  const { real_name, email, height_cm, weight_kg, age } = req.body;

  try {
    await pool.query(
      `UPDATE healthtracker.users
       SET real_name = $1,
           email = $2,
           height_cm = $3,
           weight_kg = $4,
           age = $5
       WHERE id = $6`,
      [
        real_name,
        email,
        height_cm || null,
        weight_kg || null,
        age || null,
        userId,
      ]
    );

    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.redirect("/dashboard");
  }
});

// Change password
router.post("/change-password", async function (req, res) {
  const userId = req.session?.userId || 1;
  const { password, password2 } = req.body;

  if (!password || password !== password2) {
    return res.redirect("/profile");
  }

  try {
    const { salt, hash } = hasher.hashPassword(password);

    await pool.query(
      `UPDATE healthtracker.users
       SET password = $1,
           salt = $2
       WHERE id = $3`,
      [hash, salt, userId]
    );

    res.redirect("/profile");
  } catch (err) {
    console.error(err);
    res.redirect("/profile");
  }
});

module.exports = router;