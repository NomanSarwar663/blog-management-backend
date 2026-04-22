const AppError = require("../utils/AppError");

const authorizeRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError("Authentication required.", 401));
  }

  if (!roles.includes(req.user.role)) {
    return next(new AppError("Access denied.", 403));
  }

  return next();
};

module.exports = authorizeRoles;
