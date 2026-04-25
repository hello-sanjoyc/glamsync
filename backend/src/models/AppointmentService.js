import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const AppointmentService = sequelize.define('AppointmentService', {
    appointment_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true },
    service_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true },
    name_snapshot: { type: DataTypes.STRING(120), allowNull: false },
    price_snapshot: { type: DataTypes.DECIMAL(10,2), allowNull: false },
    duration_mins_snapshot: { type: DataTypes.INTEGER, allowNull: false },
}, {
    tableName: 'appointment_services',
    timestamps: false,
});
