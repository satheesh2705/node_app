import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import Organization from "./organization.model.js";

class OrganizationDomain extends Model {}

OrganizationDomain.init(
  {
    domainId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false,
      field: "domain_id",
    },
    domainName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "domain_name",
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
    organizationId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: "organization_id",
      references: {
        model: Organization,
        key: "organization_id",
      },
      onDelete: "CASCADE",
    },
  },
  {
    sequelize,
    modelName: "OrganizationDomain",
    tableName: "organization_domains",
    schema: "lfb",
    timestamps: false,
    underscored: true,
  }
);


export default OrganizationDomain;
