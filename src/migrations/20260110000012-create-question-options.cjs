/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.question_options (
        option_id UUID NOT NULL DEFAULT gen_random_uuid(),
        question_id UUID NOT NULL,
        organization_id UUID NOT NULL,
        option_text TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,

        CONSTRAINT pk_question_options PRIMARY KEY (organization_id, option_id),

        CONSTRAINT fk_question_options_question FOREIGN KEY (question_id, organization_id)
          REFERENCES lfb.questions(question_id, organization_id)
          ON DELETE CASCADE,
        CONSTRAINT fk_question_options_organization FOREIGN KEY (organization_id)
          REFERENCES lfb.organizations(organization_id)
      ) PARTITION BY LIST (organization_id);
    `);

    // Create default partition
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.question_options_default PARTITION OF lfb.question_options DEFAULT;
    `);

    // Create index
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_question_options_question
      ON lfb.question_options(question_id);
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS lfb.question_options CASCADE;`);
  }
};
