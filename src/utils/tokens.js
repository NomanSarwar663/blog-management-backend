const jwt = require("jsonwebtoken");

const env = require("../config/env");

const buildTokenPayload = (user) => ({
  id: user._id || user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

const generateAccessToken = (user) =>
  jwt.sign(buildTokenPayload(user), env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const generateRefreshToken = (user) =>
  jwt.sign(buildTokenPayload(user), env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn,
  });

const generateAuthTokens = (user) => ({
  accessToken: generateAccessToken(user),
  refreshToken: generateRefreshToken(user),
});

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateAuthTokens,
};
