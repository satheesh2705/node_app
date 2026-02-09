/**
 * Standard pagination utility functions
 */

/**
 * Calculate pagination offset
 * @param {number} page - Current page (1-based)
 * @param {number} limit - Items per page
 * @returns {number} - Database offset value
 */
export const calculateOffset = (page = 1, limit = 10) => {
  return (Math.max(1, page) - 1) * Math.max(1, limit);
};

/**
 * Create standard pagination response
 * @param {Array} data - Results array
 * @param {number} totalCount - Total number of records
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @returns {Object} - Standardized pagination response
 */
export const createPaginationResponse = (data, totalCount, page = 1, limit = 10) => {
  const totalPages = Math.ceil(totalCount / limit);
  
  return {
    data,
    pagination: {
      currentPage: Math.max(1, page),
      perPage: Math.max(1, limit),
      totalPages,
      totalItems: totalCount,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
};

/**
 * Validate and sanitize pagination parameters
 * @param {Object} query - Request query parameters
 * @returns {Object} - Validated pagination parameters
 */
export const validatePagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10)); // Max 100 items per page
  
  return { page, limit };
};

/**
 * Create search conditions for database queries
 * @param {string} search - Search term
 * @param {Array} searchFields - Fields to search in
 * @param {Object} Op - Sequelize operators
 * @returns {Object} - Search where conditions
 */
export const createSearchConditions = (search, searchFields, Op) => {
  if (!search || !searchFields.length) {
    return {};
  }
  
  return {
    [Op.or]: searchFields.map(field => ({
      [field]: { [Op.iLike]: `%${search.trim()}%` }
    }))
  };
};