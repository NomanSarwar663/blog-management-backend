const express = require("express");

const { addComment, getPostComments } = require("../controllers/comment.controller");
const {
  createPost,
  deletePost,
  getMyPosts,
  getPostById,
  getPublicPosts,
  updatePost,
  updatePostStatus,
} = require("../controllers/post.controller");
const { authenticate, optionalAuth } = require("../middlewares/auth.middleware");
const authorizeRoles = require("../middlewares/authorize.middleware");
const validate = require("../middlewares/validate.middleware");
const { createCommentSchema } = require("../validators/comment.validator");
const {
  createPostSchema,
  listPostsQuerySchema,
  postIdParamSchema,
  updatePostSchema,
  updatePostStatusSchema,
} = require("../validators/post.validator");

const router = express.Router();

router.get("/", validate(listPostsQuerySchema, "query"), getPublicPosts);
router.get("/my", authenticate, authorizeRoles("admin", "author"), validate(listPostsQuerySchema, "query"), getMyPosts);

router.get("/:id", optionalAuth, validate(postIdParamSchema, "params"), getPostById);
router.put(
  "/:id",
  authenticate,
  authorizeRoles("admin", "author"),
  validate(postIdParamSchema, "params"),
  validate(updatePostSchema),
  updatePost
);
router.delete(
  "/:id",
  authenticate,
  authorizeRoles("admin", "author"),
  validate(postIdParamSchema, "params"),
  deletePost
);
router.patch(
  "/:id/status",
  authenticate,
  authorizeRoles("admin", "author"),
  validate(postIdParamSchema, "params"),
  validate(updatePostStatusSchema),
  updatePostStatus
);

router.post("/", authenticate, authorizeRoles("admin", "author"), validate(createPostSchema), createPost);

router.get("/:id/comments", optionalAuth, validate(postIdParamSchema, "params"), getPostComments);
router.post(
  "/:id/comments",
  authenticate,
  validate(postIdParamSchema, "params"),
  validate(createCommentSchema),
  addComment
);

module.exports = router;
