import Joi from "joi";

export const searchValidator = Joi.string().optional().allow(null, "");
export const pageValidator = Joi.number().integer().min(1).default(1);
export const limitValidator = Joi.number().integer().min(1).max(100).default(10);