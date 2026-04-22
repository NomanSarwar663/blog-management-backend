const jwt = require("jsonwebtoken");

const env = require("../config/env");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const sanitizeUser = require("../utils/sanitizeUser");
const { generateAuthTokens } = require("../utils/tokens");

const register = async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new AppError("Email is already registered.", 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: "author",
  });

  const tokens = generateAuthTokens(user);

  return res.status(201).json({
    message: "User registered successfully.",
    user: sanitizeUser(user),
    ...tokens,
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password.", 401);
  }

  const tokens = generateAuthTokens(user);

  return res.json({
    message: "Login successful.",
    user: sanitizeUser(user),
    ...tokens,
  });
};

const refresh = async (req, res) => {
  const { refreshToken } = req.body;

  let decodedToken;

  try {
    decodedToken = jwt.verify(refreshToken, env.jwtRefreshSecret);
  } catch (error) {
    throw new AppError("Invalid or expired refresh token.", 401);
  }

  const user = await User.findById(decodedToken.id);

  if (!user) {
    throw new AppError("User not found for this refresh token.", 401);
  }

  const tokens = generateAuthTokens(user);

  return res.json({
    message: "Token refreshed successfully.",
    user: sanitizeUser(user),
    ...tokens,
  });
};

module.exports = {
  register,
  login,
  refresh,
};
