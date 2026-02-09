/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.assigned_questions (
        assignment_id UUID NOT NULL DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL,
        question_id UUID NOT NULL,
        organization_id UUID NOT NULL,
        category_id UUID NOT NULL,
        status VARCHAR(20) DEFAULT 'pending' NOT NULL
          CHECK (status IN ('pending', 'completed', 'expired', 'skipped')),
        assigned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL,
        completed_at TIMESTAMPTZ NULL,
        set_id UUID NOT NULL,

        CONSTRAINT pk_assigned_questions PRIMARY KEY (organization_id, assignment_id),

        CONSTRAINT fk_assigned_organization FOREIGN KEY (organization_id)
          REFERENCES lfb.organizations(organization_id),
        CONSTRAINT fk_assigned_user FOREIGN KEY (user_id)
          REFERENCES lfb.users(user_id),
        CONSTRAINT fk_assigned_question FOREIGN KEY (question_id, organization_id)
          REFERENCES lfb.questions(question_id, organization_id),
        CONSTRAINT fk_assigned_category FOREIGN KEY (category_id)
          REFERENCES lfb.categories(category_id),

        CONSTRAINT uq_assigned_user_question_org UNIQUE (user_id, question_id, organization_id)
      ) PARTITION BY LIST (organization_id);
    `);

    // Create default partition
    await queryInterface.sequelize.query(`
      CREATE TABLE lfb.assigned_questions_default PARTITION OF lfb.assigned_questions DEFAULT;
    `);

    // Create index
    await queryInterface.sequelize.query(`
      CREATE INDEX idx_assigned_questions_user_status
      ON lfb.assigned_questions(user_id, status);
    `);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`DROP TABLE IF EXISTS lfb.assigned_questions CASCADE;`);
  }
};
