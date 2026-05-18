var express = require("express");
var router = express.Router();
const pool = require("../model/db");
const hasher = require("../modules/hasher");

// Show login page
router.get("/login", function (req, res) {
  res.render("login", { title: "Login" });
});

// Login user
router.post("/login", async function (req, res) {
  try {
    const { username, password } = req.body;

    const result = await pool.query(
      `SELECT *
       FROM healthtracker.users
       WHERE username = $1`,
      [username]
    );

    const user = result.rows[0];

    if (!user) {
      return res.render("login", {
        title: "Login",
        error: "Invalid username or password",
      });
    }

    const isValid = hasher.verifyPassword(
      password,
      user.salt,
      user.password
    );

    if (!isValid) {
      return res.render("login", {
        title: "Login",
        error: "Invalid username or password",
      });
    }

    req.session.userId = user.id;
    req.session.username = user.username;

    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.render("login", {
      title: "Login",
      error: "Login failed",
    });
  }
});

// Show register page
router.get("/register", function (req, res) {
  res.render("register", { title: "Register" });
});

// Register user
router.post("/register", async function (req, res) {
  const { username, name, email, password, password2 } = req.body;

  try {
    if (!username || !name || !email || !password || !password2) {
      return res.render("register", {
        title: "Register",
        error: "Please complete all required fields",
      });
    }

    if (password !== password2) {
      return res.render("register", {
        title: "Register",
        error: "Passwords do not match",
      });
    }

    const existingUsername = await pool.query(
      `SELECT id FROM healthtracker.users WHERE username = $1`,
      [username]
    );

    if (existingUsername.rows.length > 0) {
      return res.render("register", {
        title: "Register",
        error: "Username already exists. Please choose another.",
      });
    }

    const existingEmail = await pool.query(
      `SELECT id FROM healthtracker.users WHERE email = $1`,
      [email]
    );

    if (existingEmail.rows.length > 0) {
      return res.render("register", {
        title: "Register",
        error: "Email already exists. Please use another email.",
      });
    }

    const { salt, hash } = hasher.hashPassword(password);

    const result = await pool.query(
      `INSERT INTO healthtracker.users
       (username, real_name, email, password, salt)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, username`,
      [username, name, email, hash, salt]
    );

    req.session.userId = result.rows[0].id;
    req.session.username = result.rows[0].username;

    res.redirect("/dashboard");
  } catch (err) {
    console.error(err);
    res.render("register", {
      title: "Register",
      error: "Registration failed.",
    });
  }
});

// Logout user
router.get("/logout", function (req, res) {
  req.session.destroy(function (err) {
    if (err) {
      console.error(err);
      return res.redirect("/dashboard");
    }

    res.clearCookie("connect.sid");
    res.redirect("/login");
  });
});

module.exports = router;