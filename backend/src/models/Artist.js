import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const Artist = sequelize.define(
    "Artist",
    {
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false,
        },
        name: {
            type: DataTypes.STRING(120),
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING(191),
            allowNull: false,
            unique: true,
        },
        password_hash: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        google_calendar_token: {
            type: DataTypes.TEXT("long"),
            allowNull: true,
        },
        isd_code: {
            type: DataTypes.STRING(15),
            allowNull: false,
            defaultValue: "+91",
        },
        phone: {
            type: DataTypes.STRING(30),
            allowNull: true,
        },
        brand_name: {
            type: DataTypes.STRING(150),
            allowNull: true,
        },
        logo_url: {
            type: DataTypes.STRING(500),
            allowNull: true,
        },
        timezone: {
            type: DataTypes.STRING(64),
            allowNull: true,
            defaultValue: "Asia/Kolkata",
        },
        utc_offset: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: "+0530",
        },
        tax_percent: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
            defaultValue: 0.0,
        },
        address_line1: {
            type: DataTypes.STRING(200),
            allowNull: true,
        },
        address_line2: {
            type: DataTypes.STRING(200),
            allowNull: true,
        },
        city: {
            type: DataTypes.STRING(120),
            allowNull: true,
        },
        state: {
            type: DataTypes.STRING(120),
            allowNull: true,
        },
        postal_code: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },
        country: {
            type: DataTypes.STRING(2),
            allowNull: true,
            defaultValue: "IN",
        },
        is_active: {
            type: DataTypes.SMALLINT,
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
        tableName: "artists",
        timestamps: false,
    }
);
