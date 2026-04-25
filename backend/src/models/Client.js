import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Client = sequelize.define('Client', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    artist_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(150), allowNull: false },
    email: DataTypes.STRING(191),
    phone: DataTypes.STRING(30),
    gender: DataTypes.STRING(20),
    dob: DataTypes.DATEONLY,
    address: DataTypes.STRING(200),
    city: DataTypes.STRING(120),
    state: DataTypes.STRING(120),
    postal_code: DataTypes.STRING(20),
    country: { type: DataTypes.STRING(2), defaultValue: 'IN' },
    profile: { type: DataTypes.STRING(200), defaultValue: '/clients/profile/avatar.png' },
    notes: DataTypes.TEXT,
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
}, {
    tableName: 'clients',
    timestamps: false,
});
