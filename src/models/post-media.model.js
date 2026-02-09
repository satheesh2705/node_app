import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import Post from "./post.model.js";
import Organization from "./organization.model.js";

class PostMedia extends Model {}

PostMedia.init({
  mediaId: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
    field: "media_id",
  },
  postId: {
    type: DataTypes.UUID,
    allowNull: false,
    field: "post_id",
    references: {
        model: Post,
        key: "post_id",
    },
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
  mediaUrl: {
    type: DataTypes.STRING(500),
    allowNull: false,
    field: "media_url",
  },
  mediaType: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: "media_type",
  },
  createdAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    field: "created_at",
  }
}, {
  sequelize,
  modelName: "PostMedia",
  tableName: "post_media",
  schema: "lfb",
  timestamps: false, 
});

export default PostMedia;
