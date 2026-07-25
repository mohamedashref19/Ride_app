// utils
const AppError = require("./utils/appError");
const globalErrorHandler = require("./controllers/errorController");
// Modules
const hpp = require("hpp");
const express = require("express");
const cors = require("cors");
const mongoSanitize = require("express-mongo-sanitize");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const riderRoutes = require("./routes/riderRoutes");
const driverRoutes = require("./routes/driverRoutes");
const rideRoutes = require("./routes/rideRoutes");

const app = express();

app.set("trust proxy", 1);

//Security Middlewares
app.use(helmet());
app.use(cors());

// Rate limiting
const limiter = rateLimit({
  max: 100,
  windowMs: 60 * 60 * 1000,
  message: "Too many requests from this IP, please try again in an hour!",
});
app.use("/api", limiter);

//Dev Logging
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

//  Body Parser
app.use(express.json({ limit: "10kb" }));

// sanitizes input
// app.use(mongoSanitize());
app.use((req, res, next) => {
  if (req.body) mongoSanitize.sanitize(req.body);
  if (req.params) mongoSanitize.sanitize(req.params);
  if (req.query) mongoSanitize.sanitize(req.query);
  if (req.headers) mongoSanitize.sanitize(req.headers);
  next();
});

app.use(hpp());

// cookie parser
app.use(cookieParser(process.env.JWT_COOKIE_SECRET));

//  Routes
app.get("/", (req, res) => {
  res.status(200).send("Rider API is running successfully! 🚀");
});

app.use("/api/rider", riderRoutes);
app.use("/api/driver", driverRoutes);
app.use("/api/ride", rideRoutes);

// Undefined Routes
app.all(/(.*)/, (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global Error Handler
app.use(globalErrorHandler);
module.exports = app;
