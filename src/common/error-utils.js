import { logger } from "./logger.js";
import { handleError } from "./util.js";

/**
 * Standardized error handling utility for services
 * @param {Error} error - The caught error
 * @param {string} context - Context information (service name, function name)
 * @throws {Error} - Rethrows the handled error
 */
export const handleServiceError = (error, context) => {
  logger.error(`[SERVICE ERROR] ${context}:`, error?.message);
  throw handleError(error);
};

/**
 * Standardized error handling utility for controllers
 * @param {Error} error - The caught error
 * @param {string} context - Context information (controller name, action name)
 * @param {Object} res - Express response object
 * @returns {Object} - JSON error response
 */
export const handleControllerError = (error, context, res) => {
  logger.error(`[CONTROLLER ERROR] ${context}:`, error?.message);
  return res.status(error?.statusCode || 500).json(error);
};

/**
 * Standardized error handling for async middleware
 * @param {Function} fn - Async function to wrap
 * @returns {Function} - Wrapped function with error handling
 */
export const asyncErrorHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Database transaction error handler
 * @param {Object} transaction - Sequelize transaction object
 * @param {Error} error - The caught error
 * @param {string} context - Context information
 * @throws {Error} - Rethrows the handled error
 */
export const handleTransactionError = async (transaction, error, context) => {
  if (transaction && !transaction?.finished) {
    await transaction.rollback();
  }
  logger.error(`[TRANSACTION ERROR] ${context}:`, error?.message);
  throw handleError(error);
};

/**
 * Validation error formatter
 * @param {Object} validationError - Joi validation error
 * @returns {Object} - Formatted error response
 */
export const formatValidationError = (validationError) => {
  const errors = validationError.details.map(detail => ({
    field: detail.path.join('.'),
    message: detail.message,
  }));
  
  return {
    statusCode: 400,
    status: "error",
    message: "Validation failed",
    data: { errors },
  };
};