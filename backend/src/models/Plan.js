import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const Plan = sequelize.define(
    "Plan",
    {
        id: {
            type: DataTypes.STRING(50),
            primaryKey: true,
        },

        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },

        currency: {
            type: DataTypes.CHAR(3),
            allowNull: false,
            defaultValue: "INR",
        },

        price_monthly: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },

        price_yearly: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },

        max_services: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        max_bookings_month: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        max_posts_month: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        calendar_level: {
            type: DataTypes.ENUM("basic", "advanced"),
            allowNull: false,
            defaultValue: "basic",
        },

        notifications_level: {
            type: DataTypes.ENUM("email", "email_sms"),
            allowNull: false,
            defaultValue: "email",
        },

        google_calendar: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },

        invoice_branding: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },

        invoice_auto_reminders: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },

        analytics_basic: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },

        analytics_advanced: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },

        phone_support: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },

        email_support_level: {
            type: DataTypes.ENUM("slow", "normal", "priority"),
            allowNull: false,
            defaultValue: "slow",
        },

        data_retention_years: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },

        sort_order: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 100,
        },

        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
    },
    {
        tableName: "plans",
        timestamps: false,
    }
);
