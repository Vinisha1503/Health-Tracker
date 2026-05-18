var createError = require("http-errors");
var express = require("express");
var path = require("path");
var cookieParser = require("cookie-parser");
var logger = require("morgan");
var session = require("express-session");

var indexRouter = require("./routes/index");
var loginRouter = require("./routes/login");
var exercisesRouter = require("./routes/exercises");
var libraryRouter = require("./routes/library");
var routinesRouter = require("./routes/routines");
var mealsRouter = require("./routes/meals");
var weightsRouter = require("./routes/weights");
var goalsRouter = require("./routes/goals");
var registerRouter = require("./routes/register");
var forgotpasswordRouter = require("./routes/forgotpassword");
var profileRouter = require("./routes/profile");
var socialRouter = require("./routes/social");
var statsRouter = require("./routes/stats");

var app = express();

// view engine setup
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "pug");

app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

app.use(
	session({
		secret: "temporary_secret_change_later",
		resave: false,
		saveUninitialized: false,
	}),
);

app.use("/", indexRouter);
app.use("/", loginRouter);
app.use("/exercises", exercisesRouter);
app.use("/api/exercise", exercisesRouter);
app.use("/api/library", libraryRouter);
app.use("/api/routines", routinesRouter);
app.use("/meals", mealsRouter);
app.use("/weights", weightsRouter);
app.use("/goals", goalsRouter);
app.use("/register", registerRouter);
app.use("/forgot-password", forgotpasswordRouter);
app.use("/profile", profileRouter);
app.use("/social", socialRouter);
//app.use("/api/social", socialRouter);
app.use("/stats", statsRouter);

// catch 404 and forward to error handler
app.use(function (req, res, next) {
	next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
	// set locals, only providing error in development
	res.locals.message = err.message;
	res.locals.error = req.app.get("env") === "development" ? err : {};

	// render the error page
	res.status(err.status || 500);
	res.render("error");
});

module.exports = app;
