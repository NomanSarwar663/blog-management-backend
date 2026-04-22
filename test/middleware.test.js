const test = require("node:test");
const assert = require("node:assert/strict");

const Joi = require("joi");

const authorizeRoles = require("../src/middlewares/authorize.middleware");
const validate = require("../src/middlewares/validate.middleware");
const AppError = require("../src/utils/AppError");

const createNext = () => {
  const calls = [];

  const next = (error) => {
    calls.push(error);
  };

  next.calls = calls;
  return next;
};

test("validate strips unknown values from request payload", () => {
  const middleware = validate(
    Joi.object({
      title: Joi.string().required(),
    })
  );
  const req = {
    body: {
      title: "Hello world",
      ignored: true,
    },
  };
  const next = createNext();

  middleware(req, {}, next);

  assert.deepEqual(req.body, { title: "Hello world" });
  assert.equal(next.calls.length, 1);
  assert.equal(next.calls[0], undefined);
});

test("validate forwards AppError details for invalid payloads", () => {
  const middleware = validate(
    Joi.object({
      email: Joi.string().email().required(),
    })
  );
  const req = {
    body: {
      email: "not-an-email",
    },
  };
  const next = createNext();

  middleware(req, {}, next);

  assert.equal(next.calls.length, 1);
  assert.ok(next.calls[0] instanceof AppError);
  assert.equal(next.calls[0].statusCode, 400);
  assert.equal(next.calls[0].message, "Validation failed.");
});

test("authorizeRoles rejects unauthenticated requests", () => {
  const middleware = authorizeRoles("admin");
  const next = createNext();

  middleware({}, {}, next);

  assert.equal(next.calls.length, 1);
  assert.ok(next.calls[0] instanceof AppError);
  assert.equal(next.calls[0].statusCode, 401);
});

test("authorizeRoles allows matching roles", () => {
  const middleware = authorizeRoles("admin", "author");
  const next = createNext();

  middleware(
    {
      user: {
        role: "author",
      },
    },
    {},
    next
  );

  assert.equal(next.calls.length, 1);
  assert.equal(next.calls[0], undefined);
});
