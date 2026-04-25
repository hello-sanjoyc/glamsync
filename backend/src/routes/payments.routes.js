import express from 'express';
import {
    getPaymentsByArtist,
    getPaymentById,
    createPayment,
    deletePayment
} from '../controllers/payments.controller.js';

const router = express.Router();

// Payments
router.get('/:artistId/payments', getPaymentsByArtist);
router.get('/:artistId/payments/:paymentId', getPaymentById);
router.post('/:artistId/appointments/:appointmentId/payments', createPayment);
router.delete('/:artistId/payments/:paymentId', deletePayment);

export default router;