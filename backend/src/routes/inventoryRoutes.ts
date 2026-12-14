import { Router } from 'express';
import { InventoryController } from '../controllers/inventoryController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { requireRoles } from '../middleware/rbac';

const router = Router();

router.use(authenticate, requireTenant);

router.post('/adjust', requireRoles('Owner', 'Manager', 'Inventory Staff'), InventoryController.adjustStock);
router.get('/ledger', InventoryController.getLedger);
router.get('/low-stock', InventoryController.getLowStock);

export default router;
