import { Router } from 'express';
import { ShippingController } from '../controllers/shippingController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { requireRoles } from '../middleware/rbac';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/', ShippingController.listShipments);
router.post('/order/:orderId', requireRoles('Owner', 'Manager', 'Order Staff'), ShippingController.createShipment);
router.patch('/:id/status', requireRoles('Owner', 'Manager', 'Order Staff'), ShippingController.updateStatus);

export default router;
