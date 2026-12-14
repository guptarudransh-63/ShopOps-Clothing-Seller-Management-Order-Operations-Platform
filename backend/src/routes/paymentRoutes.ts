import { Router } from 'express';
import { PaymentController } from '../controllers/paymentController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { requireRoles } from '../middleware/rbac';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/', PaymentController.listPayments);
router.get('/order/:orderId', PaymentController.getOrderPayments);
router.post('/order/:orderId', requireRoles('Owner', 'Manager', 'Order Staff'), PaymentController.recordPayment);
router.post('/order/:orderId/refund', requireRoles('Owner', 'Manager'), PaymentController.recordRefund);

export default router;
