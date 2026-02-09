import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import Organization from "./organization.model.js";
import Category from "./category.model.js";

class Question extends Model {}

Question.init(
  {
    questionId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: "question_id",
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
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "category_id",
      references: {
        model: Category,
        key: "category_id",
      },
    },
    questionText: {
      type: DataTypes.TEXT,
      allowNull: false,
      field: "question_text",
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
      field: "is_active",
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
    modelName: "Question",
    tableName: "questions",
    schema:'lfb',
    timestamps: false,
  }
);

export default Question;
