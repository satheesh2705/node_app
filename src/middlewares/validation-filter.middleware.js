import { CONSTANT_MESSAGE } from "../common/constants.js";

export const validationFilter =
  (validationSchema, type) => async (req, res, next) => {
    try {
      await validationSchema?.validateAsync(req[type], { abortEarly: false });
      next();
    } catch (error) {
      if (error.isJoi) {
        return res.status(400).send({
          success: false,
          message: CONSTANT_MESSAGE.VALIDATION.ERROR,
          details: error.details.map((detail) => detail.message),
        });
      }

      return res.status(500).send({
        success: false,
        message: CONSTANT_MESSAGE.AUTH.INTERNAL_SERVER_ERROR,
      });
    }
  };
