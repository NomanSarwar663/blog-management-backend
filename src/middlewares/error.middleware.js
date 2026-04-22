const AppError = require("../utils/AppError");

const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
};

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid resource id.",
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: "Validation failed.",
      details: Object.values(err.errors).map((error) => error.message),
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      message: "A record with this value already exists.",
    });
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }

  if (err instanceof AppError) {
    return res.status(statusCode).json({
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  return res.status(statusCode).json({
    message: "Internal server error.",
  });
};

module.exports = {
  notFound,
  errorHandler,
};
