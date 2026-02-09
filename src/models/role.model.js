import { DataTypes, Model } from "sequelize";
import sequelize from "../config/database.js";

class Role extends Model {}

Role.init(
  {
    roleId: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      field: "role_id",
    },
    name: {
      type: DataTypes.ENUM("super_admin", "org_admin", "org_user"),
      allowNull: false,
      unique: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: "Role",
    tableName: "roles",
    schema:'lfb',
    timestamps: true,
    underscored: true,
  },
);

export default Role;
