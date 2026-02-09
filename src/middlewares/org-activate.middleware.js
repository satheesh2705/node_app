import { verifyEncryptedToken } from "../common/util.js";
import dotenv from "dotenv";
import { CONSTANT_MESSAGE } from "../common/constants.js";
import { logger } from "../common/logger.js";

dotenv.config();

export const workspaceActivationMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader) {
      return res.status(400).json({
        code: 400,
        message:
          CONSTANT_MESSAGE.MESSAGE.TOKEN_MISSING ||
          "Activation token is missing",
      });
    }

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : authHeader;

    if (!token) {
      throw new Error(CONSTANT_MESSAGE.MESSAGE.TOKEN_MISSING);
    }

    const payload = verifyEncryptedToken(
      token,
      process.env.WORKSPACE_ACTIVATION_TOKEN_SECRET,
      process.env.ENCRYPTION_SECRET
    );

    if (payload?.error) {
      return res.status(401).json({
        code: 401,
        message: payload.error || "Invalid or expired activation token",
      });
    }

    if (!payload.organizationId || !payload.email) {
      return res.status(401).json({
        code: 401,
        message: "Invalid token: missing organizationId or adminEmail",
      });
    }

    req.activationInfo = payload;
    next();
  } catch (error) {
    logger.error("[ERROR] in workspaceActivationMiddleware:", error?.message);
    return res.status(401).json({
      code: 401,
      message:
        error?.message || "Unauthorized: Invalid or expired activation token",
    });
  }
};
