/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.questions (
        question_id UUID NOT NULL DEFAULT gen_random_uuid(),
        organization_id UUID NOT NULL,
        category_id UUID NOT NULL,
        question_text TEXT NOT NULL,
        is_active BOOLEAN DEFAULT TRUE NOT NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,

        CONSTRAINT pk_questions PRIMARY KEY (organization_id, question_id),

        CONSTRAINT fk_questions_organization FOREIGN KEY (organization_id)
          REFERENCES lfb.organizations(organization_id),
        CONSTRAINT fk_questions_category FOREIGN KEY (category_id)
          REFERENCES lfb.categories(category_id)
      ) PARTITION BY LIST (organization_id);
    `);

    // Create default partition
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.questions_default PARTITION OF lfb.questions DEFAULT;
    `);

    // Create indexes
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_questions_category
      ON lfb.questions(category_id, is_active);
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS lfb.questions CASCADE;`);
  }
};
