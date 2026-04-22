const express = require("express");

const { getPostStats } = require("../controllers/stats.controller");
const { authenticate } = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/authorize.middleware");

const router = express.Router();

router.get("/posts", authenticate, authorizeRoles("admin"), getPostStats);

module.exports = router;
