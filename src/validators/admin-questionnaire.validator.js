import Joi from "joi";
import { pageValidator, limitValidator, searchValidator } from "./index.js";

const optionSchema = Joi.object({
  value: Joi.string().required()
});

const questionSchema = Joi.object({
  question: Joi.string().required(),
  options: Joi.array().items(optionSchema).min(2).max(4).required()
});

export const quizSchema = Joi.object({
  questions: Joi.array().items(questionSchema).min(1).required(),
  categoryId:Joi.string().required()
});

export const getAllQuestionnaires = Joi.object({
  search: searchValidator,
  page: pageValidator,
  limit: limitValidator,
  startDate: searchValidator,
  endDate: searchValidator,
});

export const getUserStatesSchema = Joi.object({
  search: searchValidator,
  page: pageValidator,
  limit: limitValidator,
  isActive: Joi.string().valid("active", "inactive").optional().allow(null, ""),
});


export const getUserAnswerInfo = Joi.object({
  userId: Joi.string().required(),
  setId: Joi.string().required(),
  categoryId: Joi.string().required(),
});
