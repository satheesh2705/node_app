import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import Question from "./question.model.js";
import Organization from "./organization.model.js";

class QuestionOption extends Model {}

QuestionOption.init(
  {
    optionId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: "option_id",
    },
    organizationId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "organization_id",
      references: {
        model: Organization,
        key: "organization_id",
      },
    },
    questionId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "question_id",
      references: {
        model: Question,
        key: "question_id",
      },
    },
    optionText: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: "option_text",
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false,
      field: "created_at",
    },
  },
  {
    sequelize,
    modelName: "Option",
    tableName: "question_options",
    schema:'lfb',
    timestamps: false,
  }
);

export default QuestionOption;
