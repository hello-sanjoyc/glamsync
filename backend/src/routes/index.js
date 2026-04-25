import express from 'express';
import utilityRoutes from './utility.routes.js';
import authRoutes from './auth.routes.js';
import artistRoutes from './artists.routes.js';
import paymentRoutes from './payments.routes.js';

const router = express.Router();

// Root route
router.get('/', (req, res) =>
    res.render('home', { title: 'Welcome to My Diary App' })
);

// ==============================
// API v1 Routes
// ==============================
router.use('/api/v1/utility', utilityRoutes);
router.use('/api/v1/auth', authRoutes);
router.use('/api/v1/artists', artistRoutes);
router.use('/api/v1/payments', paymentRoutes);

export default router;
