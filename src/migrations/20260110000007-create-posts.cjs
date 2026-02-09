/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Create partitioned posts table using raw SQL
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.posts (
        post_id UUID NOT NULL DEFAULT gen_random_uuid(),
        organization_id UUID NOT NULL,
        user_id UUID NOT NULL,
        category_id UUID,
        content TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT pk_posts PRIMARY KEY (organization_id, post_id),

        CONSTRAINT fk_post_organization FOREIGN KEY (organization_id)
          REFERENCES lfb.organizations(organization_id),
        CONSTRAINT fk_post_user FOREIGN KEY (user_id)
          REFERENCES lfb.users(user_id),
        CONSTRAINT fk_post_category FOREIGN KEY (category_id)
          REFERENCES lfb.categories(category_id)
          ON UPDATE CASCADE ON DELETE SET NULL
      ) PARTITION BY LIST (organization_id);
    `);

    // Create default partition
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.posts_default PARTITION OF lfb.posts DEFAULT;
    `);

    // Create indexes
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_posts_org_user_created
      ON lfb.posts(organization_id, user_id, created_at DESC);
    `);

    await queryInterface.sequelize.query(`
      CREATE INDEX idx_posts_category
      ON lfb.posts(category_id, created_at DESC);
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS lfb.posts CASCADE;`);
  }
};
