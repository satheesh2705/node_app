import { CONSTANT_MESSAGE } from "../common/constants.js";
import { logger } from "../common/logger.js";
import { HttpError } from "../common/response-handler.js";
import { StatusCodes as HttpStatus } from "http-status-codes";

export const adminGuardMiddleware = (req, res, next) => {
  try {
    const user = req.user;

    if (user.roleId !== 549) {
      throw new HttpError(CONSTANT_MESSAGE.MESSAGE.NO_ACCESS,HttpStatus.FORBIDDEN );
    }
    next();
  } catch (error) {
    logger.error("[ERROR] in adminGuardMiddleware:", error?.message);
    return res.status(400).json({
      code: 401,
      message: error?.message || "Unauthorized: Invalid or expired token",
    });
  }
};
