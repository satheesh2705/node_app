/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.post_media (
        media_id UUID NOT NULL DEFAULT gen_random_uuid(),
        post_id UUID NOT NULL,
        organization_id UUID NOT NULL,
        media_url VARCHAR(500) NOT NULL,
        media_type VARCHAR(50) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

        CONSTRAINT pk_post_media PRIMARY KEY (organization_id, media_id),

        CONSTRAINT fk_post_media_post FOREIGN KEY (post_id, organization_id)
          REFERENCES lfb.posts(post_id, organization_id)
          ON DELETE CASCADE,
        CONSTRAINT fk_post_media_organization FOREIGN KEY (organization_id)
          REFERENCES lfb.organizations(organization_id)
      ) PARTITION BY LIST (organization_id);
    `);

    // Create default partition
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.post_media_default PARTITION OF lfb.post_media DEFAULT;
    `);

    // Create index
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_post_media_post
      ON lfb.post_media(post_id);
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS lfb.post_media CASCADE;`);
  }
};
