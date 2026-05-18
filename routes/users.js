var express = require("express");
var router = express.Router();
const pool = require("../model/db");

// Show register page
router.get("/register", function (req, res) {
  res.render("register", { title: "Register" });
});

// Register user
router.post("/register", async function (req, res) {
  const { username, name, email, password, height, current_weight } = req.body;

  try {
    const sql = `
      INSERT INTO healthtracker.users 
      (username, name, email, password_hash, height, current_weight)
      VALUES ($1, $2, $3, $4, $5, $6)
    `;

    await pool.query(sql, [
      username,
      name,
      email,
      password,
      height,
      current_weight,
    ]);

    res.redirect("/users/login");
  } catch (err) {
    console.error(err);
    res.render("register", { title: "Register", error: "Registration failed" });
  }
});

// Show login page
router.get("/login", function (req, res) {
  res.render("login", { title: "Login" });
});

// Login user
router.post("/login", async function (req, res) {
  const { username, password } = req.body;

  try {
    const sql = `
      SELECT * FROM healthtracker.users
      WHERE username = $1 AND password_hash = $2
    `;

    const result = await pool.query(sql, [username, password]);

    if (result.rows.length > 0) {
      res.render("dashboard", { title: "Dashboard", user: result.rows[0] });
    } else {
      res.render("login", { title: "Login", error: "Invalid login details" });
    }
  } catch (err) {
    console.error(err);
    res.render("login", { title: "Login", error: "Login failed" });
  }
});

module.exports = router;