const express = require("express");

const { login, refresh, register } = require("../controllers/auth.controller");
const validate = require("../middlewares/validate.middleware");
const { loginSchema, refreshSchema, registerSchema } = require("../validators/auth.validator");

const router = express.Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.post("/refresh", validate(refreshSchema), refresh);

module.exports = router;
