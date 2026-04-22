const Comment = require("../models/Comment");
const Post = require("../models/Post");
const AppError = require("../utils/AppError");

const canAccessDraftPost = (req, post) =>
  Boolean(
    req.user &&
      (req.user.role === "admin" || String(post.author?._id || post.author) === String(req.user.id))
  );

const getPostComments = async (req, res) => {
  const post = await Post.findById(req.params.id).select("status author");

  if (!post) {
    throw new AppError("Post not found.", 404);
  }

  if (post.status !== "published" && !canAccessDraftPost(req, post)) {
    throw new AppError("Post not found.", 404);
  }

  const comments = await Comment.find({ post: post._id })
    .populate("author", "name email role")
    .sort({ createdAt: -1 });

  return res.json({
    comments,
    count: comments.length,
  });
};

const addComment = async (req, res) => {
  const post = await Post.findById(req.params.id).select("status author");

  if (!post) {
    throw new AppError("Post not found.", 404);
  }

  if (post.status !== "published" && !canAccessDraftPost(req, post)) {
    throw new AppError("You cannot comment on this post.", 403);
  }

  const comment = await Comment.create({
    content: req.body.content,
    author: req.user.id,
    post: post._id,
  });

  const populatedComment = await Comment.findById(comment._id).populate("author", "name email role");

  return res.status(201).json({
    message: "Comment added successfully.",
    comment: populatedComment,
  });
};

module.exports = {
  getPostComments,
  addComment,
};
