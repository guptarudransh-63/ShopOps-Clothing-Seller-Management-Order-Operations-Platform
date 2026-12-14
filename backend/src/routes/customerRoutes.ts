import { Router } from 'express';
import { CustomerController } from '../controllers/customerController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';

const router = Router();

router.use(authenticate, requireTenant);

router.get('/', CustomerController.listCustomers);
router.post('/', CustomerController.createCustomer);
router.get('/:id', CustomerController.getCustomerProfile);
router.patch('/:id', CustomerController.updateCustomer);

export default router;
