import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Payment = sequelize.define('Payment', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    artist_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    appointment_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    invoice_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true },
    receipt_no: { type: DataTypes.STRING(20), allowNull: true },
    payment_mode: { type: DataTypes.ENUM('cash','upi','card','bank','other'), defaultValue: 'cash' },
    payment_amount: { type: DataTypes.DECIMAL(10,2), allowNull: false },
    payment_date: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    payment_ref_no: { type: DataTypes.STRING(120), allowNull: true },
    payment_ref_date: { type: DataTypes.DATE, allowNull: true },
    bank_name: { type: DataTypes.STRING(120), allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, {
    tableName: 'payments',
    timestamps: false,
});
