import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const AppointmentAddon = sequelize.define('AppointmentAddon', {
    appointment_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true },
    addon_id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true },
    name_snapshot: { type: DataTypes.STRING(120), allowNull: false },
    price_snapshot: { type: DataTypes.DECIMAL(10,2), allowNull: false },
    duration_mins_snapshot: { type: DataTypes.INTEGER, allowNull: false },
}, {
    tableName: 'appointment_addons',
    timestamps: false,
});
