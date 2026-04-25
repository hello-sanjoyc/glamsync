import express from 'express';
import {
    getInvoicesByArtist,
    getInvoiceById,
    createInvoice,
    updateInvoice,
    deleteInvoice,
    updateInvoiceStatus,
    sendInvoiceEmail
} from '../controllers/invoices.controller.js';

const router = express.Router();

// Invoices


export default router;
