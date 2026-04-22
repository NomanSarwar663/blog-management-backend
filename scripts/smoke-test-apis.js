const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const createJsonRequest = async (baseUrl, path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
};

const logStep = (message) => {
  console.log(`\n[smoke] ${message}`);
};

const run = async () => {
  const mongoServer = await MongoMemoryServer.create();

  process.env.MONGO_URI = mongoServer.getUri();
  process.env.JWT_SECRET = "smoke-test-access-secret";
  process.env.JWT_REFRESH_SECRET = "smoke-test-refresh-secret";
  process.env.JWT_EXPIRES_IN = "15m";
  process.env.JWT_REFRESH_EXPIRES_IN = "7d";

  const connectDB = require("../src/config/db");
  const app = require("../src/app");
  const User = require("../src/models/User");

  await connectDB(process.env.MONGO_URI);

  const server = await new Promise((resolve) => {
    const httpServer = app.listen(0, () => resolve(httpServer));
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    logStep("health check");
    const health = await createJsonRequest(baseUrl, "/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.status, "ok");

    logStep("register author");
    const registerResponse = await createJsonRequest(baseUrl, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Jane Author",
        email: "jane@example.com",
        password: "password123",
      }),
    });
    assert.equal(registerResponse.status, 201);
    assert.equal(registerResponse.data.user.role, "author");
    assert.ok(registerResponse.data.accessToken);
    assert.ok(registerResponse.data.refreshToken);

    logStep("login author");
    const authorLogin = await createJsonRequest(baseUrl, "/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "jane@example.com",
        password: "password123",
      }),
    });
    assert.equal(authorLogin.status, 200);
    assert.equal(authorLogin.data.user.email, "jane@example.com");
    assert.equal(authorLogin.data.user.password, undefined);

    logStep("refresh token");
    const refreshResponse = await createJsonRequest(baseUrl, "/api/auth/refresh", {
      method: "POST",
      body: JSON.stringify({
        refreshToken: authorLogin.data.refreshToken,
      }),
    });
    assert.equal(refreshResponse.status, 200);
    assert.ok(refreshResponse.data.accessToken);
    assert.ok(refreshResponse.data.refreshToken);

    logStep("create admin account for login testing");
    await User.create({
      name: "Admin User",
      email: "admin@example.com",
      password: "password123",
      role: "admin",
    });

    const adminLogin = await createJsonRequest(baseUrl, "/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "admin@example.com",
        password: "password123",
      }),
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, "admin");

    logStep("create draft post as author");
    const createPost = await createJsonRequest(baseUrl, "/api/posts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authorLogin.data.accessToken}`,
      },
      body: JSON.stringify({
        title: "Getting started with React",
        content: "React is a flexible library for building interfaces and reusable components.",
        status: "draft",
        tags: ["React", "Frontend", "react"],
      }),
    });
    assert.equal(createPost.status, 201);
    assert.equal(createPost.data.post.status, "draft");
    assert.deepEqual(createPost.data.post.tags, ["react", "frontend"]);

    const postId = createPost.data.post._id;

    logStep("public feed should hide drafts");
    const publicFeedBeforePublish = await createJsonRequest(baseUrl, "/api/posts");
    assert.equal(publicFeedBeforePublish.status, 200);
    assert.equal(publicFeedBeforePublish.data.posts.length, 0);

    logStep("author feed should include own draft");
    const myPosts = await createJsonRequest(baseUrl, "/api/posts/my?page=1&limit=10", {
      headers: {
        Authorization: `Bearer ${authorLogin.data.accessToken}`,
      },
    });
    assert.equal(myPosts.status, 200);
    assert.equal(myPosts.data.posts.length, 1);

    logStep("draft post should be hidden from anonymous users");
    const anonymousDraftRead = await createJsonRequest(baseUrl, `/api/posts/${postId}`);
    assert.equal(anonymousDraftRead.status, 404);

    logStep("draft post should be visible to owner");
    const ownerDraftRead = await createJsonRequest(baseUrl, `/api/posts/${postId}`, {
      headers: {
        Authorization: `Bearer ${authorLogin.data.accessToken}`,
      },
    });
    assert.equal(ownerDraftRead.status, 200);
    assert.equal(ownerDraftRead.data.post._id, postId);

    logStep("non-owner author should be blocked from updates");
    const secondAuthor = await createJsonRequest(baseUrl, "/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Another Author",
        email: "second@example.com",
        password: "password123",
      }),
    });
    const blockedUpdate = await createJsonRequest(baseUrl, `/api/posts/${postId}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${secondAuthor.data.accessToken}`,
      },
      body: JSON.stringify({
        title: "Unauthorized edit attempt",
      }),
    });
    assert.equal(blockedUpdate.status, 403);

    logStep("publish and update the post as owner");
    const publishPost = await createJsonRequest(baseUrl, `/api/posts/${postId}/status`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${authorLogin.data.accessToken}`,
      },
      body: JSON.stringify({
        status: "published",
      }),
    });
    assert.equal(publishPost.status, 200);
    assert.equal(publishPost.data.post.status, "published");

    const updatePost = await createJsonRequest(baseUrl, `/api/posts/${postId}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${authorLogin.data.accessToken}`,
      },
      body: JSON.stringify({
        title: "Getting started with React and Vite",
        tags: ["react", "vite", "frontend"],
      }),
    });
    assert.equal(updatePost.status, 200);
    assert.equal(updatePost.data.post.title, "Getting started with React and Vite");

    logStep("public feed should return the published post");
    const publicFeedAfterPublish = await createJsonRequest(
      baseUrl,
      "/api/posts?search=react&page=1&limit=5"
    );
    assert.equal(publicFeedAfterPublish.status, 200);
    assert.equal(publicFeedAfterPublish.data.posts.length, 1);
    assert.equal(publicFeedAfterPublish.data.pagination.totalPosts, 1);

    logStep("comments endpoints should allow authenticated users");
    const addComment = await createJsonRequest(baseUrl, `/api/posts/${postId}/comments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secondAuthor.data.accessToken}`,
      },
      body: JSON.stringify({
        content: "Great post. The React and Vite combo feels fast.",
      }),
    });
    assert.equal(addComment.status, 201);
    assert.equal(addComment.data.comment.author.email, "second@example.com");

    const getComments = await createJsonRequest(baseUrl, `/api/posts/${postId}/comments`);
    assert.equal(getComments.status, 200);
    assert.equal(getComments.data.count, 1);
    assert.equal(getComments.data.comments[0].content, "Great post. The React and Vite combo feels fast.");

    logStep("admin stats should aggregate posts");
    const stats = await createJsonRequest(baseUrl, "/api/stats/posts", {
      headers: {
        Authorization: `Bearer ${adminLogin.data.accessToken}`,
      },
    });
    assert.equal(stats.status, 200);
    assert.equal(stats.data.totalPosts, 1);
    assert.equal(stats.data.publishedPosts, 1);
    assert.equal(stats.data.draftPosts, 0);
    assert.equal(stats.data.topAuthors.length, 1);

    logStep("admin can delete the post");
    const deletePost = await createJsonRequest(baseUrl, `/api/posts/${postId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${adminLogin.data.accessToken}`,
      },
    });
    assert.equal(deletePost.status, 200);

    const finalPublicFeed = await createJsonRequest(baseUrl, "/api/posts");
    assert.equal(finalPublicFeed.status, 200);
    assert.equal(finalPublicFeed.data.posts.length, 0);

    console.log("\n[smoke] All required API flows passed.");
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });

    await mongoose.disconnect();
    await mongoServer.stop();
  }
};

run().catch((error) => {
  console.error("\n[smoke] API smoke test failed.");
  console.error(error);
  process.exit(1);
});
