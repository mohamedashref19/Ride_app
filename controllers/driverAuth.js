const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const Driver = require("../models/Driver");
const CatchAsync = require("../utils/CatchAsync");
const AppError = require("../utils/appError");

const createSendToken = (user, statusCode, res) => {
  const token = jwt.sign(
    { id: user._id, role: "driver" },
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

exports.registerDriver = CatchAsync(async (req, res, next) => {
  const { name, email, phone, password, carDetails } = req.body;

  const existingDriver = await Driver.findOne({ $or: [{ phone }, { email }] });
  if (existingDriver) {
    return next(
      new AppError(
        "Phone number or email is already registered. Please log in.",
        400,
      ),
    );
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const newDriver = await Driver.create({
    name,
    email,
    phone,
    password: hashedPassword,
    carDetails,
  });

  createSendToken(newDriver, 201, res);
});

exports.loginDriver = CatchAsync(async (req, res, next) => {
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
  const driver = await Driver.findOne(query).select("+password");

  if (!driver || !(await bcrypt.compare(password, driver.password))) {
    return next(new AppError("Incorrect credentials", 401));
  }

  createSendToken(driver, 200, res);
});
