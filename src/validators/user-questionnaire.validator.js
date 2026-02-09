import Joi from "joi";
import { searchValidator } from "./index.js";

export const getUserCateGories = Joi.object({
  search: searchValidator,
  status: Joi.string()
    .valid("pending", "completed", "expired")
    .optional().allow(null, ""),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
});

export const getUserQuestionnaires = Joi.object({
  setId: Joi.string().required(),
  categoryId:Joi.string().required(),
  status: Joi.string()
    .valid("pending", "completed", "expired")
    .optional().allow(null, ""),
  search: searchValidator,

});

export const saveUserQuestionsValidator = Joi.object({
  answers: Joi.array()
    .items(
      Joi.object({
        questionId: Joi.string().uuid().required(),
        optionId: Joi.string().uuid().required(),
        setId: Joi.string().uuid().required(),
      })
    )
    .min(1)
    .unique((a, b) => a.questionId === b.questionId) 
    .required()
});