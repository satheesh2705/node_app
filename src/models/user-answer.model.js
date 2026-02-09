import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import User from "./user.model.js";
import Option from "./options.model.js";
import Organization from "./organization.model.js";
import Question from "./question.model.js";

class UserAnswer extends Model {}

UserAnswer.init(
  {
    answerId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: "answer_id",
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
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "user_id",
      references: {
        model: User,
        key: "user_id",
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
    optionId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "option_id",
      references: {
        model: Option,
        key: "option_id",
      },
    },
    answeredAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false,
      field: "answered_at",
    },
    setId:{
      type: DataTypes.UUID,
      allowNull: false,
      field: "set_id",
    },
  },
  {
    sequelize,
    modelName: "UserAnswer",
    tableName: "user_answers",
    schema:'lfb',
    timestamps: false,
    underscored: true,
  }
);

export default UserAnswer;
