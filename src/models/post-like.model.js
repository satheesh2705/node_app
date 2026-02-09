import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import User from "./user.model.js";
import Organization from "./organization.model.js";

class PostLike extends Model {}

PostLike.init(
  {
    likeId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: "like_id",
    },
    postId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "post_id",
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
    organizationId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: "organization_id",
      references: {
        model: Organization,
        key: "organization_id",
      },
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    sequelize,
    modelName: "PostLike",
    tableName: "post_likes",
    schema:'lfb',
    timestamps: false,
  },
);

export default PostLike;
