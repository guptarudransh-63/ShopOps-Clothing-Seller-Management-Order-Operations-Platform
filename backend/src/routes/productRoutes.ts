import { Router } from 'express';
import { ProductController } from '../controllers/productController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { requireRoles } from '../middleware/rbac';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/', ProductController.listProducts);
router.post('/', requireRoles('Owner', 'Manager', 'Inventory Staff'), ProductController.createProduct);

router.get('/export/csv', ProductController.exportCsv);
router.post('/import/preview', requireRoles('Owner', 'Manager', 'Inventory Staff'), ProductController.previewCsv);
router.post('/import/commit', requireRoles('Owner', 'Manager', 'Inventory Staff'), ProductController.commitCsv);

router.get('/:id', ProductController.getProductById);
router.patch('/:id', requireRoles('Owner', 'Manager', 'Inventory Staff'), ProductController.updateProduct);
router.post('/:id/variants', requireRoles('Owner', 'Manager', 'Inventory Staff'), ProductController.addVariant);
router.post('/:id/duplicate', requireRoles('Owner', 'Manager'), ProductController.duplicateProduct);

export default router;
