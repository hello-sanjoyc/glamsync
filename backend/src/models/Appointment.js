import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Appointment = sequelize.define('Appointment', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    artist_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    client_id: { type: DataTypes.BIGINT.UNSIGNED },
    status: {
        type: DataTypes.ENUM('pending','scheduled','completed','cancelled'),
        defaultValue: 'pending'
    },
    payment_status: {
        type: DataTypes.ENUM('unpaid','partial','paid'),
        defaultValue: 'unpaid'
    },
    start_at: DataTypes.DATE,
    end_at: DataTypes.DATE,
    address: DataTypes.STRING(200),
    city: DataTypes.STRING(120),
    state: DataTypes.STRING(100),
    postal_code: DataTypes.STRING(20),
    travel_fee: { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
    original_amt: { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
    discount_type: { type: DataTypes.ENUM('none','flat','percent'), defaultValue: 'none' },
    discount_value: { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
    taxable_amt: { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
    tax_percent: { type: DataTypes.DECIMAL(5,2), defaultValue: 0 },
    tax_amt: { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
    total: { type: DataTypes.DECIMAL(10,2), defaultValue: 0 },
    notes: DataTypes.TEXT,
    source: { type: DataTypes.ENUM('admin','artist','public_link'), defaultValue: 'artist' },
    has_invoice: { type: DataTypes.SMALLINT, defaultValue: 0 },
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
}, {
    tableName: 'appointments',
    timestamps: false,
});
