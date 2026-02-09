import Joi from "joi";
import { pageValidator, limitValidator, searchValidator } from "./index.js";
 

export const sendOtpSchema = Joi.object({
  identifier: Joi.string().required(),
  channel: Joi.string().valid("sms", "email").required(),
});

export const verifyOtpSchema = Joi.object({
  email: Joi.string().required(),
  code: Joi.string().length(6).required(),
});

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

export const createUserSchema = Joi.object({
  organizationId: Joi.string().uuid().required(),
  name: Joi.string().max(150).optional().allow(null, ""),
  email: Joi.string().email().max(150).required(),
});

export const activateUserSchema = Joi.object({
  organizationId: Joi.string().uuid().required(),
  email: Joi.string().email().max(150).required(),
  password: Joi.string().min(6).required(),
});

export const authHeaderSchema = Joi.object({
  authorization: Joi.string().required(),
}).unknown(true);

export const sendOtpShema = Joi.object({
  email: Joi.string().required(),
});

export const updatePasswordSchema = Joi.object({
  newPassword: Joi.string().min(6).required(),
  email: Joi.string().required(),
});

export const getOrganizationList = Joi.object({
  search: searchValidator,
  page: pageValidator,
  limit: limitValidator,
});
