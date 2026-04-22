const test = require("node:test");
const assert = require("node:assert/strict");

const { buildPagination, buildSearchQuery, normalizeTags } = require("../src/utils/query");

test("normalizeTags trims, lowercases, and removes duplicates", () => {
  const tags = normalizeTags([" React ", "node", "react", "", " NODE "]);

  assert.deepEqual(tags, ["react", "node"]);
});

test("buildSearchQuery escapes special regex characters", () => {
  const query = buildSearchQuery("react.js");
  const titleRegex = query.$or[0].title;

  assert.equal(titleRegex.source, "react\\.js");
  assert.equal(titleRegex.flags, "i");
});

test("buildPagination returns navigation flags and totals", () => {
  const pagination = buildPagination(2, 5, 12);

  assert.deepEqual(pagination, {
    currentPage: 2,
    totalPages: 3,
    totalPosts: 12,
    hasNext: true,
    hasPrev: true,
  });
});
