import { Router } from 'express';
import authRoutes from './authRoutes';
import businessRoutes from './businessRoutes';
import productRoutes from './productRoutes';
import inventoryRoutes from './inventoryRoutes';
import customerRoutes from './customerRoutes';
import orderRoutes from './orderRoutes';
import paymentRoutes from './paymentRoutes';
import shippingRoutes from './shippingRoutes';
import returnRoutes from './returnRoutes';
import reportRoutes from './reportRoutes';
import notificationRoutes from './notificationRoutes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/workspaces', businessRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/customers', customerRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/shipping', shippingRoutes);
router.use('/returns', returnRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);

export default router;
