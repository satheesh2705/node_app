/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.post_comments (
        comment_id UUID NOT NULL DEFAULT gen_random_uuid(),
        post_id UUID NOT NULL,
        organization_id UUID NOT NULL,
        user_id UUID NOT NULL,
        comment TEXT NOT NULL,
        reply_comment_id UUID NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT pk_post_comments PRIMARY KEY (organization_id, comment_id),

        CONSTRAINT fk_post_comments_post FOREIGN KEY (post_id, organization_id)
          REFERENCES lfb.posts(post_id, organization_id)
          ON DELETE CASCADE,
        CONSTRAINT fk_post_comments_user FOREIGN KEY (user_id)
          REFERENCES lfb.users(user_id),
        CONSTRAINT fk_post_comments_organization FOREIGN KEY (organization_id)
          REFERENCES lfb.organizations(organization_id),
        CONSTRAINT fk_post_comments_reply FOREIGN KEY (reply_comment_id, organization_id)
          REFERENCES lfb.post_comments(comment_id, organization_id)
          ON DELETE CASCADE
      ) PARTITION BY LIST (organization_id);
    `);

    // Create default partition
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.post_comments_default PARTITION OF lfb.post_comments DEFAULT;
    `);

    // Create indexes
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_post_comments_post
      ON lfb.post_comments(post_id);
    `);

    await queryInterface.sequelize.query(`
      CREATE INDEX idx_post_comments_parent
      ON lfb.post_comments(post_id, reply_comment_id)
      WHERE reply_comment_id IS NULL;
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS lfb.post_comments CASCADE;`);
  }
};
