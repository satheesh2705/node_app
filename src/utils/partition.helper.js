import sequelize from '../config/database.js';
import { logger } from '../common/logger.js';

/**
 * List of all partitioned tables in the system
 */
const PARTITIONED_TABLES = [
  'posts',
  'post_media',
  'post_likes',
  'post_comments',
  'questions',
  'question_options',
  'assigned_questions',
  'user_answers'
];

/**
 * Creates partitions for a specific organization across all partitioned tables
 * @param {string} organizationId - UUID of the organization
 * @param {string} organizationName - Name of the organization (used for partition naming)
 */
export async function createOrganizationPartitions(organizationId, organizationName) {
  const sanitizedName = organizationName.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 30);
  const partitionSuffix = `org_${sanitizedName}`;

  try {
    for (const tableName of PARTITIONED_TABLES) {
      const partitionName = `${tableName}_${partitionSuffix}`;

      logger.info(`Creating partition ${partitionName} for organization ${organizationId}`);

      await sequelize.query(`
        CREATE TABLE IF NOT EXISTS lfb.${partitionName}
        PARTITION OF lfb.${tableName}
        FOR VALUES IN ('${organizationId}');
      `);

      logger.info(`✅ Partition ${partitionName} created successfully`);
    }

    logger.info(`All partitions created for organization: ${organizationName} (${organizationId})`);
    return true;
  } catch (error) {
    logger.error(`Error creating partitions for organization ${organizationId}:`, error);
    throw error;
  }
}

/**
 * Drops partitions for a specific organization (use with caution!)
 * @param {string} organizationId - UUID of the organization
 * @param {string} organizationName - Name of the organization
 */
export async function dropOrganizationPartitions(organizationId, organizationName) {
  const sanitizedName = organizationName.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 30);
  const partitionSuffix = `org_${sanitizedName}`;

  try {
    for (const tableName of PARTITIONED_TABLES) {
      const partitionName = `${tableName}_${partitionSuffix}`;

      logger.info(`Dropping partition ${partitionName}`);

      await sequelize.query(`
        DROP TABLE IF EXISTS lfb.${partitionName} CASCADE;
      `);

      logger.info(`✅ Partition ${partitionName} dropped successfully`);
    }

    logger.info(`All partitions dropped for organization: ${organizationName} (${organizationId})`);
    return true;
  } catch (error) {
    logger.error(`Error dropping partitions for organization ${organizationId}:`, error);
    throw error;
  }
}

/**
 * Lists all partitions for a given table
 * @param {string} tableName - Name of the table
 */
export async function listTablePartitions(tableName) {
  try {
    const [results] = await sequelize.query(`
      SELECT
        schemaname,
        tablename as partition_name,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
      FROM pg_tables
      WHERE schemaname = 'lfb'
        AND tablename LIKE '${tableName}_%'
      ORDER BY tablename;
    `);

    return results;
  } catch (error) {
    logger.error(`Error listing partitions for table ${tableName}:`, error);
    throw error;
  }
}

/**
 * Gets partition statistics for all partitioned tables
 */
export async function getPartitionStats() {
  try {
    const stats = {};

    for (const tableName of PARTITIONED_TABLES) {
      const partitions = await listTablePartitions(tableName);
      stats[tableName] = {
        total_partitions: partitions.length,
        partitions: partitions
      };
    }

    return stats;
  } catch (error) {
    logger.error('Error getting partition statistics:', error);
    throw error;
  }
}
