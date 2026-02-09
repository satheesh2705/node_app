import Joi from "joi";
import { pageValidator, limitValidator, searchValidator } from "./index.js";

export const createPostSchema = Joi.object({
  categoryId: Joi.string().required(),
  content: Joi.string().trim().max(2000).optional().allow(null, ""),
  imageFile: Joi.object().optional(),
  audioFile: Joi.object().optional(),
});
export const getAllPostsSchema = Joi.object({
  search: searchValidator,
  page: pageValidator,
  limit: limitValidator,
  startDate: Joi.date().allow("").optional(),
  endDate: Joi.date().allow("").optional(),
  byUserId: Joi.boolean().default(false),
  latest: Joi.boolean().allow("", null).optional(),
  isTrending: Joi.boolean().allow("", null).optional(),
  categoryId: Joi.string().allow("", null).optional(),
  status: Joi.number().valid(0, 1).optional(),
  sortBy: Joi.string().valid("createdAt", "content").optional(),
  sortOrder: Joi.string().valid("ASC", "DESC").optional(),
});

export const createComment = Joi.object({
  postId: Joi.string().required(),
  comment: Joi.string().trim().max(2000).required(),
  replyCommentId: Joi.string().optional().allow("", null)
});


export const getInteractionInfo = Joi.object({
  postId:Joi.string().required(),
  page: pageValidator,
  limit: limitValidator,
})

export const getCategoriesList = Joi.object({
  search: Joi.string().allow("").optional(),
  isTrending:Joi.boolean().allow("", null)
});

export const passwordSchema = Joi.object({
  password: Joi.string().min(8).required(),
});

export const getTrendingPostsSchema = Joi.object({
  search: searchValidator,
  page: pageValidator,
  limit: limitValidator,
  categoryId:Joi.string().optional()
})

