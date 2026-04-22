const Joi = require("joi");

const { objectId } = require("./common.validator");

const tagSchema = Joi.string().trim().min(1).max(30);

const createPostSchema = Joi.object({
  title: Joi.string().trim().min(3).max(150).required(),
  content: Joi.string().trim().min(10).required(),
  status: Joi.string().valid("draft", "published").default("draft"),
  tags: Joi.array().items(tagSchema).default([]),
});

const updatePostSchema = Joi.object({
  title: Joi.string().trim().min(3).max(150),
  content: Joi.string().trim().min(10),
  status: Joi.string().valid("draft", "published"),
  tags: Joi.array().items(tagSchema),
}).min(1);

const updatePostStatusSchema = Joi.object({
  status: Joi.string().valid("draft", "published").required(),
});

const listPostsQuerySchema = Joi.object({
  search: Joi.string().trim().allow(""),
  status: Joi.string().valid("draft", "published"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  sortBy: Joi.string().valid("createdAt", "updatedAt", "title").default("createdAt"),
  order: Joi.string().valid("asc", "desc").default("desc"),
});

const postIdParamSchema = Joi.object({
  id: objectId.required(),
});

module.exports = {
  createPostSchema,
  updatePostSchema,
  updatePostStatusSchema,
  listPostsQuerySchema,
  postIdParamSchema,
};
