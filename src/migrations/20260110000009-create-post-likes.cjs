/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.post_likes (
        like_id UUID NOT NULL DEFAULT gen_random_uuid(),
        post_id UUID NOT NULL,
        organization_id UUID NOT NULL,
        user_id UUID NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT pk_post_likes PRIMARY KEY (organization_id, like_id),

        CONSTRAINT fk_post_likes_post FOREIGN KEY (post_id, organization_id)
          REFERENCES lfb.posts(post_id, organization_id)
          ON DELETE CASCADE,
        CONSTRAINT fk_post_likes_user FOREIGN KEY (user_id)
          REFERENCES lfb.users(user_id),
        CONSTRAINT fk_post_likes_organization FOREIGN KEY (organization_id)
          REFERENCES lfb.organizations(organization_id),

        CONSTRAINT uq_post_likes_user_post UNIQUE (post_id, user_id, organization_id)
      ) PARTITION BY LIST (organization_id);
    `);

    // Create default partition
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.post_likes_default PARTITION OF lfb.post_likes DEFAULT;
    `);

    // Create index
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_post_likes_post_user
      ON lfb.post_likes(post_id, user_id);
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS lfb.post_likes CASCADE;`);
  }
};
