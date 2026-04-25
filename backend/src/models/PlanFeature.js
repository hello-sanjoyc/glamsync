import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const PlanFeature = sequelize.define(
    "PlanFeature",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        plan_id: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },

        feature_name: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },

        feature_value: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        is_active: {
            type: DataTypes.SMALLINT,
            allowNull: false,
            defaultValue: 1,
        },
        sort_order: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 100,
        },
    },
    {
        tableName: "plan_features",
        timestamps: false,
    }
);
