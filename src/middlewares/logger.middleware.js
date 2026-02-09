import pinoHttp from "pino-http";
import { logger } from "../common/logger.js";

export const loggerMiddleware = pinoHttp({
  logger,
  serializers: {
    req: () => undefined, // 🚫 no request dump
    res: () => undefined, // 🚫 no response dump
  },
  customLogLevel: function (_req, res, err) {
    if (res.statusCode >= 500 || err) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
  customSuccessMessage: function (req, res) {
    return `${req.method} ${req.url} ${res.statusCode}`;
  },
  customErrorMessage: function (req, res, err) {
    return `${req.method} ${req.url} ${res.statusCode} - ${err.message}`;
  },
});
