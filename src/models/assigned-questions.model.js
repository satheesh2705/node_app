import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import User from "./user.model.js";
import Question from "./question.model.js";
import Organization from "./organization.model.js";
import Category from "./category.model.js";

class AssignedQuestion extends Model {}

AssignedQuestion.init(
  {
    assignmentId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: "assignment_id",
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
    categoryId:{
      type: DataTypes.UUID,
      allowNull: false,
      field: "category_id",
      references: {
        model: Category,
        key: "category_id",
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
    status: {
      type: DataTypes.ENUM("pending", "completed", "expired", "skipped"),
      defaultValue: "pending",
      allowNull: false,
    },
    assignedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      allowNull: false,
      field: "assigned_at",
    },
    completedAt: {
      type: DataTypes.DATE,
      field: "completed_at",
    },
     setId:{
      type: DataTypes.UUID,
      allowNull: false,
      field: "set_id",
    },
  },
  {
    sequelize,
    modelName: "AssignedQuestion",
    tableName: "assigned_questions",
    schema:'lfb',
    timestamps: false,
    underscored: true,
  }
);

export default AssignedQuestion;
