import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const UsageTracking = sequelize.define(
    "UsageTracking",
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

        usage_type: {
            type: DataTypes.ENUM(
                "bookings",
                "services",
                "posts",
                "sms",
                "invoices"
            ),
            allowNull: false,
        },

        subscription_id: {
            type: DataTypes.BIGINT,
            allowNull: false,
        },

        usage_count: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },

        // CORE FIELDS FOR CYCLE-BASED TRACKING
        cycle_start_date: {
            type: DataTypes.DATE,
            allowNull: false,
        },

        cycle_end_date: {
            type: DataTypes.DATE,
            allowNull: false,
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
        tableName: "usage_tracking",
        timestamps: false,
        indexes: [
            {
                name: "unique_usage_per_cycle",
                unique: true,
                fields: [
                    "artist_id",
                    "usage_type",
                    "cycle_start_date",
                    "cycle_end_date",
                ],
            },
        ],
    }
);
