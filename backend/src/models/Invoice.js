import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Invoice = sequelize.define('Invoice', {
    id: { type: DataTypes.BIGINT.UNSIGNED, autoIncrement: true, primaryKey: true },
    artist_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    appointment_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    number: { type: DataTypes.STRING(50), allowNull: false },
    original_amt: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
    discount_type: { type: DataTypes.STRING(10), defaultValue: 'flat' },
    discount_value: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
    taxable_amt: DataTypes.DECIMAL(10, 2),
    tax_rate: DataTypes.DECIMAL(5, 2),
    tax_amt: DataTypes.DECIMAL(10, 2),
    total_amt: DataTypes.DECIMAL(10, 2),
    issued_at: DataTypes.DATE,
    due_at: DataTypes.DATE,
    status: { type: DataTypes.ENUM('draft','sent','paid','void'), defaultValue: 'draft', allowNull: false },
    pdf_url: DataTypes.STRING(500),
    invoice_data: DataTypes.TEXT('long'),
    is_sent: { type: DataTypes.SMALLINT, defaultValue: 0 },
    sent_by: DataTypes.STRING(20),
    sent_on: DataTypes.DATE,
    created_at: DataTypes.DATE,
    updated_at: DataTypes.DATE,
}, {
    tableName: 'invoices',
    timestamps: false,
});
