import { DataTypes } from "sequelize";
import { sequelize } from "../config/db.js";

export const Enquiry = sequelize.define(
    "Enquiry",
    {
        id: {
            type: DataTypes.BIGINT.UNSIGNED,
            autoIncrement: true,
            primaryKey: true,
        },
        artist_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
        name: { type: DataTypes.STRING(150), allowNull: false },
        email: { type: DataTypes.STRING(191), allowNull: true },
        phone: { type: DataTypes.STRING(30), allowNull: true },
        service_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
        desired_at: { type: DataTypes.DATE, allowNull: false },
        notes: { type: DataTypes.TEXT, allowNull: true },
        status: {
            type: DataTypes.ENUM("pending", "converted", "rejected"),
            allowNull: false,
            defaultValue: "pending",
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        converted_appointment_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: true,
        },
    },
    {
        tableName: "booking_requests",
        timestamps: false,
    }
);
