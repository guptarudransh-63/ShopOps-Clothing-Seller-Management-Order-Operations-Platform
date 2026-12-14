import { Router } from 'express';
import { ReportController } from '../controllers/reportController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { requireRoles } from '../middleware/rbac';

const router = Router();

router.use(authenticate, requireTenant);

// Permitted for Owner, Manager
router.get('/dashboard', ReportController.getDashboardMetrics);
router.get('/sales', requireRoles('Owner', 'Manager'), ReportController.getSalesAnalytics);
router.get('/valuation', requireRoles('Owner', 'Manager'), ReportController.getInventoryValuation);

export default router;
