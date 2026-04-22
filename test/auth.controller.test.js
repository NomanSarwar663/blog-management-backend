const { afterEach, test } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const { login, refresh, register } = require("../src/controllers/auth.controller");
const env = require("../src/config/env");
const User = require("../src/models/User");

const originalMethods = {
  create: User.create,
  findById: User.findById,
  findOne: User.findOne,
};

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

afterEach(() => {
  User.create = originalMethods.create;
  User.findById = originalMethods.findById;
  User.findOne = originalMethods.findOne;
});

test("register always creates an author and returns tokens", async () => {
  let createdPayload;

  User.findOne = async () => null;
  User.create = async (payload) => {
    createdPayload = payload;

    return {
      _id: "507f1f77bcf86cd799439011",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      email: payload.email,
      name: payload.name,
      role: payload.role,
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    };
  };

  const req = {
    body: {
      name: "Jane Author",
      email: "jane@example.com",
      password: "password123",
    },
  };
  const res = createResponse();

  await register(req, res);

  assert.equal(createdPayload.role, "author");
  assert.equal(res.statusCode, 201);
  assert.equal(res.body.user.role, "author");
  assert.ok(res.body.accessToken);
  assert.ok(res.body.refreshToken);
});

test("login returns sanitized user data on valid credentials", async () => {
  User.findOne = () => ({
    select: async () => ({
      _id: "507f1f77bcf86cd799439011",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      email: "admin@example.com",
      name: "Admin User",
      role: "admin",
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      comparePassword: async () => true,
    }),
  });

  const req = {
    body: {
      email: "admin@example.com",
      password: "password123",
    },
  };
  const res = createResponse();

  await login(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.email, "admin@example.com");
  assert.equal(res.body.user.role, "admin");
  assert.equal(res.body.user.password, undefined);
  assert.ok(res.body.accessToken);
  assert.ok(res.body.refreshToken);
});

test("refresh returns a new token pair for a valid refresh token", async () => {
  User.findById = async (id) => ({
    _id: id,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    email: "jane@example.com",
    name: "Jane Author",
    role: "author",
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  });

  const refreshToken = jwt.sign(
    {
      id: "507f1f77bcf86cd799439011",
      email: "jane@example.com",
      name: "Jane Author",
      role: "author",
    },
    env.jwtRefreshSecret,
    {
      expiresIn: "7d",
    }
  );

  const req = {
    body: {
      refreshToken,
    },
  };
  const res = createResponse();

  await refresh(req, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.role, "author");
  assert.ok(res.body.accessToken);
  assert.ok(res.body.refreshToken);
});
