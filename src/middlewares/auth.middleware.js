import { verifyEncryptedToken } from "../common/util.js";
import dotenv from "dotenv";
import { CONSTANT_MESSAGE } from "../common/constants.js";
import { logger } from "../common/logger.js";

dotenv.config();

export const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];

    if (!authHeader) {
      throw new Error(CONSTANT_MESSAGE.MESSAGE.AUTHORIZATION_HEADER_MISSING);
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (!token) {
      throw new Error(CONSTANT_MESSAGE.MESSAGE.TOKEN_MISSING);
    }

    const userInfo = verifyEncryptedToken(
      token,
      process.env.ACCESS_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET
    );

    if (userInfo?.error) {
      throw new Error(userInfo.error);
    }

    req.user = userInfo;
    next();
  } catch (error) {
    logger.error("[ERROR] in authMiddleware:", error?.message);
    return res.status(401).json({
      code: 401,
      message: error?.message || "Unauthorized: Invalid or expired token",
    });
  }
};
