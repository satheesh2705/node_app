/**
 * Database query optimization utilities
 */

/**
 * Standard user attributes for queries (avoid SELECT *)
 */
export const USER_ATTRIBUTES = [
  'userId', 'name', 'email', 'profileUrl', 'isActive', 'createdAt'
];

/**
 * Standard question attributes for queries
 */
export const QUESTION_ATTRIBUTES = [
  'questionId', 'questionText', 'isActive', 'createdAt', 'categoryId'
];

/**
 * Standard category attributes for queries
 */
export const CATEGORY_ATTRIBUTES = [
  'categoryId', 'categoryName', 'description', 'iconUrl', 'status'
];

/**
 * Standard post attributes for queries
 */
export const POST_ATTRIBUTES = [
  'postId', 'title', 'description', 'createdAt', 'updatedAt', 'userId'
];

/**
 * Create optimized include options for Sequelize queries
 * @param {Object} model - Sequelize model
 * @param {Array} attributes - Attributes to select
 * @param {Object} where - Where conditions
 * @param {boolean} required - Whether join is required
 * @returns {Object} Sequelize include options
 */
export const createInclude = (model, attributes = [], where = {}, required = false) => {
  return {
    model,
    attributes: attributes.length > 0 ? attributes : undefined,
    where: Object.keys(where).length > 0 ? where : undefined,
    required,
  };
};

/**
 * Standard pagination options for Sequelize queries
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @param {Array} order - Order clauses
 * @returns {Object} Sequelize pagination options
 */
export const createPaginationOptions = (page = 1, limit = 10, order = [['createdAt', 'DESC']]) => {
  const offset = Math.max(0, (page - 1) * limit);
  return {
    limit: Math.max(1, limit),
    offset,
    order,
  };
};

/**
 * Optimize count queries by using COUNT(*) instead of findAndCountAll
 * @param {Object} model - Sequelize model
 * @param {Object} where - Where conditions
 * @returns {Promise<number>} Count result
 */
export const getOptimizedCount = async (model, where = {}) => {
  const result = await model.count({ where });
  return result;
};

/**
 * Create search where conditions with proper indexing hints
 * @param {string} searchTerm - Search term
 * @param {Array} searchFields - Fields to search
 * @param {Object} Op - Sequelize operators
 * @returns {Object} Where conditions
 */
export const createSearchWhere = (searchTerm, searchFields, Op) => {
  if (!searchTerm || !searchFields.length) {
    return {};
  }
  
  return {
    [Op.or]: searchFields.map(field => ({
      [field]: { 
        [Op.iLike]: `%${searchTerm.trim()}%`
      }
    }))
  };
};