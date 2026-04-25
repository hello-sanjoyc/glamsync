import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Service = sequelize.define('Service', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    artist_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    name: { type: DataTypes.STRING(120), allowNull: false },
    description: DataTypes.TEXT,
    base_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    duration_mins: { type: DataTypes.INTEGER, allowNull: false },
    active: { type: DataTypes.BOOLEAN, defaultValue: true },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
}, {
    tableName: 'services',
    timestamps: false,
});
