var express = require("express");
var router = express.Router();

// Show page
router.get("/", function (req, res) {
  res.render("forgotpassword", {
    pageTitle: "Health Tracker — Forgot Password",
  });
});

// Handle form submit
router.post("/", function (req, res) {
  const { email } = req.body;

  console.log("Reset requested for:", email);

  res.render("forgotpassword", {
    pageTitle: "Health Tracker — Forgot Password",
    message:
      "If an account exists with that email, a reset link will be sent.",
  });
});

module.exports = router;