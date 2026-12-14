import { Router } from 'express';
import { OrderController } from '../controllers/orderController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { requireRoles } from '../middleware/rbac';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/', OrderController.listOrders);
router.post('/', requireRoles('Owner', 'Manager', 'Order Staff'), OrderController.createOrder);

router.get('/queue/packing', OrderController.getPackingQueue);
router.get('/picking-list', OrderController.getPickingList);

router.get('/:id', OrderController.getOrderById);
router.patch('/:id/status', requireRoles('Owner', 'Manager', 'Order Staff'), OrderController.updateFulfillmentStatus);
router.get('/:id/packing-slip', OrderController.downloadPackingSlip);

export default router;
