const Comment = require("../models/Comment");
const Post = require("../models/Post");
const AppError = require("../utils/AppError");
const { buildPagination, buildSearchQuery, normalizeTags } = require("../utils/query");

const AUTHOR_POPULATION = "name email role";
const ALLOWED_SORT_FIELDS = new Set(["createdAt", "updatedAt", "title"]);

const isAdmin = (req) => req.user?.role === "admin";

const isOwner = (post, userId) => String(post.author?._id || post.author) === String(userId);

const canManagePost = (req, post) => Boolean(req.user && (isAdmin(req) || isOwner(post, req.user.id)));

const buildPostFilters = ({ search, status, authorId, onlyPublished }) => {
  const filters = {
    ...buildSearchQuery(search),
  };

  if (onlyPublished) {
    filters.status = "published";
  } else if (status) {
    filters.status = status;
  }

  if (authorId) {
    filters.author = authorId;
  }

  return filters;
};

const buildSortOptions = (sortBy, order) => ({
  [ALLOWED_SORT_FIELDS.has(sortBy) ? sortBy : "createdAt"]: order === "asc" ? 1 : -1,
});

const getPublicPosts = async (req, res) => {
  const { search, page, limit, sortBy, order } = req.query;
  const skip = (page - 1) * limit;
  const filters = buildPostFilters({ search, onlyPublished: true });

  const [posts, totalPosts] = await Promise.all([
    Post.find(filters)
      .populate("author", AUTHOR_POPULATION)
      .sort(buildSortOptions(sortBy, order))
      .skip(skip)
      .limit(limit),
    Post.countDocuments(filters),
  ]);

  return res.json({
    posts,
    pagination: buildPagination(page, limit, totalPosts),
  });
};

const getMyPosts = async (req, res) => {
  const { search, status, page, limit, sortBy, order } = req.query;
  const skip = (page - 1) * limit;
  const filters = buildPostFilters({
    search,
    status,
    authorId: isAdmin(req) ? null : req.user.id,
  });

  const [posts, totalPosts] = await Promise.all([
    Post.find(filters)
      .populate("author", AUTHOR_POPULATION)
      .sort(buildSortOptions(sortBy, order))
      .skip(skip)
      .limit(limit),
    Post.countDocuments(filters),
  ]);

  return res.json({
    posts,
    pagination: buildPagination(page, limit, totalPosts),
  });
};

const getPostById = async (req, res) => {
  const post = await Post.findById(req.params.id).populate("author", AUTHOR_POPULATION);

  if (!post) {
    throw new AppError("Post not found.", 404);
  }

  if (post.status !== "published" && !canManagePost(req, post)) {
    throw new AppError("Post not found.", 404);
  }

  return res.json({ post });
};

const createPost = async (req, res) => {
  const post = await Post.create({
    ...req.body,
    tags: normalizeTags(req.body.tags),
    author: req.user.id,
  });

  const populatedPost = await Post.findById(post._id).populate("author", AUTHOR_POPULATION);

  return res.status(201).json({
    message: "Post created successfully.",
    post: populatedPost,
  });
};

const updatePost = async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    throw new AppError("Post not found.", 404);
  }

  if (!canManagePost(req, post)) {
    throw new AppError("You do not have permission to update this post.", 403);
  }

  if (req.body.title !== undefined) {
    post.title = req.body.title;
  }

  if (req.body.content !== undefined) {
    post.content = req.body.content;
  }

  if (req.body.status !== undefined) {
    post.status = req.body.status;
  }

  if (req.body.tags !== undefined) {
    post.tags = normalizeTags(req.body.tags);
  }

  await post.save();

  const populatedPost = await Post.findById(post._id).populate("author", AUTHOR_POPULATION);

  return res.json({
    message: "Post updated successfully.",
    post: populatedPost,
  });
};

const deletePost = async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    throw new AppError("Post not found.", 404);
  }

  if (!canManagePost(req, post)) {
    throw new AppError("You do not have permission to delete this post.", 403);
  }

  await Promise.all([post.deleteOne(), Comment.deleteMany({ post: post._id })]);

  return res.json({
    message: "Post deleted successfully.",
  });
};

const updatePostStatus = async (req, res) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    throw new AppError("Post not found.", 404);
  }

  if (!canManagePost(req, post)) {
    throw new AppError("You do not have permission to change this post status.", 403);
  }

  post.status = req.body.status;
  await post.save();

  const populatedPost = await Post.findById(post._id).populate("author", AUTHOR_POPULATION);

  return res.json({
    message: "Post status updated successfully.",
    post: populatedPost,
  });
};

module.exports = {
  getPublicPosts,
  getMyPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  updatePostStatus,
};
