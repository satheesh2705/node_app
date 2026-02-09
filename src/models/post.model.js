import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import User from "./user.model.js";
import Category from "./category.model.js";
import Organization from "./organization.model.js";

class Post extends Model {}

Post.init(
  {
    postId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: "post_id",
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
    categoryId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "category_id",
      references: {
        model: Category,
        key: "category_id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    sequelize,
    modelName: "Post",
    tableName: "posts",
    schema:'lfb',
    timestamps: false,
  },
);
  

export default Post;
