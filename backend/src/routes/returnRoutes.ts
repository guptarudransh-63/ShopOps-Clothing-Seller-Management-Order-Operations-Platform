import { Router } from 'express';
import { ReturnController } from '../controllers/returnController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { requireRoles } from '../middleware/rbac';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/', ReturnController.listReturns);
router.post('/', requireRoles('Owner', 'Manager', 'Order Staff'), ReturnController.createReturn);
router.patch('/:id/status', requireRoles('Owner', 'Manager'), ReturnController.updateStatus);
router.patch('/:id/inspect', requireRoles('Owner', 'Manager', 'Inventory Staff'), ReturnController.inspectReturn);
router.post('/:id/resolve/refund', requireRoles('Owner', 'Manager'), ReturnController.resolveRefund);
router.post('/:id/resolve/exchange', requireRoles('Owner', 'Manager'), ReturnController.resolveExchange);

export default router;
