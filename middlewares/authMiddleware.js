const jwt = require("jsonwebtoken");
const { promisify } = require("util");
const Rider = require("../models/Rider");
const Driver = require("../models/Driver");
const CatchAsync = require("../utils/CatchAsync");
const AppError = require("../utils/appError");

exports.protect = CatchAsync(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies.jwt && req.cookies.jwt !== "loggedOut") {
    token = req.cookies.jwt;
  }

  if (!token) {
    return next(
      new AppError("You are not logged in! Please log in to get access.", 401),
    );
  }

  const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);

  let currentUser;
  if (decoded.role === "rider") {
    currentUser = await Rider.findById(decoded.id);
  } else if (decoded.role === "driver") {
    currentUser = await Driver.findById(decoded.id);
  }

  if (!currentUser) {
    return next(
      new AppError(
        "The user belonging to this token does no longer exist.",
        401,
      ),
    );
  }

  if (currentUser.passwordChangedAt) {
    const changedTimestamp = parseInt(
      currentUser.passwordChangedAt.getTime() / 1000,
      10,
    );
    if (decoded.iat < changedTimestamp) {
      return next(
        new AppError(
          "User recently changed password! Please log in again.",
          401,
        ),
      );
    }
  }

  req.user = currentUser;
  req.user.role = decoded.role;
  next();
});

exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    // roles = ['driver', 'admin'] على سبيل المثال
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError("You do not have permission to perform this action", 403),
      );
    }
    next();
  };
};

exports.logout = CatchAsync(async (req, res, next) => {
  if (req.user) {
    req.user.fcmToken = null;
    await req.user.save({ validateBeforeSave: false });
  }

  res.cookie("jwt", "loggedOut", {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });

  res.status(200).json({
    status: "success",
    message: "Logged out successfully",
    data: null,
  });
});
