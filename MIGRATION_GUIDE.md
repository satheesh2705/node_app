# Database Migration Guide

## Overview
This project uses Sequelize CLI for database migrations with PostgreSQL partitioning by `organization_id` for performance optimization.

## Setup Complete ✅

The following has been set up:
- ✅ Sequelize CLI installed
- ✅ Migration directory structure created
- ✅ 14 migration files created (6 non-partitioned + 8 partitioned tables)
- ✅ Role seeder created
- ✅ NPM scripts added to package.json
- ✅ Partition helper utilities created

## Partitioned Tables

The following tables are partitioned by LIST on `organization_id`:
1. `posts`
2. `post_media`
3. `post_likes`
4. `post_comments`
5. `questions`
6. `question_options`
7. `assigned_questions`
8. `user_answers`

## Important: Composite Primary Keys

All partitioned tables use **composite primary keys** that include `organization_id`:
- Example: `PRIMARY KEY (organization_id, post_id)`

This is **REQUIRED** for PostgreSQL list partitioning to work correctly.

## Next Steps (TODO)

### Step 2: Run Migrations

```bash
# Check migration status
npm run db:migrate:status

# Run all migrations
npm run db:migrate

# Seed roles
npm run db:seed
```


Apply this change to all 8 partitioned table models:
- ✅ post.model.js
- ✅ post-media.model.js
- ✅ post-like.model.js
- ✅ post-comment.model.js
- ✅ question.model.js
- ✅ options.model.js
- ✅ assigned-questions.model.js
- ✅ user-answer.model.js


### Automatic Partition Creation
Use the partition helper when creating new organizations:

```javascript
import { createPartitions } from './services/public.service.js'
// After creating an organization
const newOrg = await Organization.create({
  name: "Acme Corp",
  // ... other fields
});

// Create dedicated partitions for this organization
await createPartitions(newOrg.organizationId, newOrg.name);
```

### Manual Partition Creation
```sql
-- Example: Create partitions for a specific organization
CREATE TABLE lfb.posts_org_acme PARTITION OF lfb.posts
FOR VALUES IN ('org-uuid-here');

CREATE TABLE lfb.post_media_org_acme PARTITION OF lfb.post_media
FOR VALUES IN ('org-uuid-here');
-- ... repeat for all 8 partitioned tables
```

## Migration Commands

```bash
# Run migrations
npm run db:migrate

# Undo last migration
npm run db:migrate:undo

# Undo all migrations (DANGER!)
npm run db:migrate:undo:all

# Check migration status
npm run db:migrate:status

# Run seeders
npm run db:seed

# Undo seeders
npm run db:seed:undo
```

## Partition Management

### List Partitions
```javascript
import { listTablePartitions, getPartitionStats } from './utils/partition.helper.js';

// List partitions for a specific table
const postsPartitions = await listTablePartitions('posts');

// Get stats for all partitioned tables
const stats = await getPartitionStats();
```

### Drop Organization Partitions (Use with Caution!)
```javascript
import { dropOrganizationPartitions } from './utils/partition.helper.js';

// Only use when deleting an organization
await dropOrganizationPartitions(orgId, orgName);


### Default Partitions
Each partitioned table has a `_default` partition that catches records without specific organization partitions. This ensures data is never rejected.

### Performance Best Practices
1. Create dedicated partitions for high-traffic organizations
2. Use `organization_id` in WHERE clauses for partition pruning
3. Monitor partition sizes and create new partitions as needed
4. Include `organization_id` in all queries to partitioned tables

## Troubleshooting

### Migration Fails
```bash
# Check database connection
psql -U $DB_USER -d $DB_NAME -h $DB_HOST

# Check migration status
npm run db:migrate:status

# Check logs for specific errors
```

### Model Sync Issues
After updating models with composite keys, restart your application to pick up changes.

### Partition Not Found Errors
Ensure `organization_id` is always included in queries to partitioned tables, or data will go to the default partition.

## Rolling Back

If you need to rollback:

```bash
# Undo last migration
npm run db:migrate:undo

# Or undo all (WARNING: Drops all tables)
npm run db:migrate:undo:all
```

## Production Deployment

1. Backup your database before running migrations
2. Test migrations in staging first
3. Run migrations during low-traffic periods
4. Monitor partition creation for new organizations
5. Set up alerts for partition size growth

---

For questions or issues, refer to the Sequelize and PostgreSQL documentation.
