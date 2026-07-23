const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const Rider = require("../models/Rider");
const CatchAsync = require("../utils/CatchAsync");
const AppError = require("../utils/appError");

const createSendToken = (user, statusCode, res) => {
  const token = jwt.sign(
    { id: user._id, role: "rider" },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN,
    },
  );

  const cookieOptions = {
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    httpOnly: true,
  };

  if (process.env.NODE_ENV === "production") cookieOptions.secure = true;

  res.cookie("jwt", token, cookieOptions);

  user.password = undefined;

  res.status(statusCode).json({
    status: "success",
    token,
    data: {
      user,
    },
  });
};

exports.registerRider = CatchAsync(async (req, res, next) => {
  const { name, email, phone, password } = req.body;

  const existingRider = await Rider.findOne({ $or: [{ phone }, { email }] });
  if (existingRider) {
    return next(
      new AppError(
        "Phone number or email is already registered. Please log in.",
        400,
      ),
    );
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const newRider = await Rider.create({
    name,
    email,
    phone,
    password: hashedPassword,
  });

  createSendToken(newRider, 201, res);
});

exports.loginRider = CatchAsync(async (req, res, next) => {
  const { email, phone, password } = req.body;

  if ((!email && !phone) || !password) {
    return next(
      new AppError(
        "Please provide email or phone number along with password!",
        400,
      ),
    );
  }

  const query = email ? { email } : { phone };
  const rider = await Rider.findOne(query).select("+password");

  if (!rider || !(await bcrypt.compare(password, rider.password))) {
    return next(new AppError("Incorrect credentials", 401));
  }

  createSendToken(rider, 200, res);
});
