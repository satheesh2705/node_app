import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";
import Organization from "./organization.model.js";
import Role from "./role.model.js";

class User extends Model {}

User.init(
  {
    userId: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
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
    roleId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: "role_id",
      references: {
        model: Role,
        key: "role_id",
      },
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      field: "name",
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: true,
      unique: true,
      field: "email",
    },
    profileUrl: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "profile_url",
    },
    isActive: {
      type:  DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      field: "is_active",
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "password_hash",
    },
    isDeleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      field: "is_deleted",
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
      allowNull: false,
    },
    updatedAt: {
      type: DataTypes.DATE,
      field: "updated_at",
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    modelName: "User",
    tableName: "users",
    schema:'lfb',
    timestamps: true,
    underscored: true,
  }
);

User.belongsTo(Organization, { foreignKey: "organizationId" });
Organization.hasMany(User, { foreignKey: "organizationId" });
User.belongsTo(Role, { foreignKey: "roleId" });

export default User;
