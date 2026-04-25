import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const SubscriptionHistory = sequelize.define(
    "SubscriptionHistory",
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        artist_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        subscription_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },
        plan_id: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        billing_cycle: {
            type: DataTypes.ENUM("monthly", "yearly"),
            allowNull: false,
        },
        original_start_date: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },
        plan_start_date: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },
        cycle_start_date: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        cycle_end_date: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        renewal_status: {
            type: DataTypes.ENUM("active", "expired", "cancelled", "trial"),
            allowNull: false,
            defaultValue: "active",
        },
        is_active: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 1,
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
    },
    {
        tableName: "subscription_history",
        timestamps: false,
        hooks: {
            beforeUpdate: (row) => {
                row.updated_at = new Date();
            },
        },
    }
);
