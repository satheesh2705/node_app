/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.user_answers (
        answer_id UUID NOT NULL DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        question_id UUID NOT NULL,
        option_id UUID,
        organization_id UUID NOT NULL,
        answered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
        set_id UUID NOT NULL,

        CONSTRAINT pk_user_answers PRIMARY KEY (organization_id, answer_id),

        CONSTRAINT fk_user_answers_organization FOREIGN KEY (organization_id)
          REFERENCES lfb.organizations(organization_id),
        CONSTRAINT fk_user_answers_user FOREIGN KEY (user_id)
          REFERENCES lfb.users(user_id),
        CONSTRAINT fk_user_answers_question FOREIGN KEY (question_id, organization_id)
          REFERENCES lfb.questions(question_id, organization_id),
        CONSTRAINT fk_user_answers_option FOREIGN KEY (option_id, organization_id)
          REFERENCES lfb.question_options(option_id, organization_id),

        CONSTRAINT uq_user_answers_user_question_org UNIQUE (user_id, question_id, organization_id)
      ) PARTITION BY LIST (organization_id);
    `);

    // Create default partition
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.user_answers_default PARTITION OF lfb.user_answers DEFAULT;
    `);

    // Create index
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_user_answers_user_set
      ON lfb.user_answers(user_id, set_id, question_id);
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS lfb.user_answers CASCADE;`);
  }
};
