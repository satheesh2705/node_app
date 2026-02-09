import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";

class Category extends Model {}

Category.init(
  {
    categoryId: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
      field: "category_id",
      defaultValue: DataTypes.UUIDV4,
    },
    categoryName: {
      type: DataTypes.STRING(150),
      allowNull: false,
      field: "category_name",
    },
    iconUrl: {
      type: DataTypes.STRING,
      field: "icon_url",
    },
    description: {
      type: DataTypes.STRING,
      field: "description",
    },
    status: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      field: "status",
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "created_at",
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      field: "updated_at",
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: "Category",
    tableName: "categories",
    schema:'lfb',
    timestamps: true,
    underscored: true,
  },
);

export default Category;
