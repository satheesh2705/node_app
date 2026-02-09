import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";

class Organization extends Model {}

Organization.init(
  {
    organizationId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
      field: "organization_id",
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    logoUrl: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "logo_url",
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
    updatedAt: {
      type: DataTypes.DATE,
      field: "updated_at",
    },
  },
  {
    sequelize,
    modelName: "Organization",
    tableName: "organizations",
    schema:'lfb',
    timestamps: true,
    underscored: true,
  }
);

export default Organization;
