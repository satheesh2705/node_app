import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import Organization from "./organization.model.js";

class PostComment extends Model {}

PostComment.init(
  {
    commentId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      field: "comment_id",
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
    comment: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
      replyCommentId: {    
      type: DataTypes.UUID,
      allowNull: true,     
      field: "reply_comment_id",
      references: {
        model: "post_comments",
        key: "comment_id",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
  },
  {
    sequelize,
    modelName: "PostComment",
    tableName: "post_comments",
    schema:'lfb',
    timestamps: false,
  },
);

export default PostComment;
