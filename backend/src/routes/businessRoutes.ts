import { Router } from 'express';
import { BusinessController } from '../controllers/businessController';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { requireRoles } from '../middleware/rbac';

const router = Router();

router.use(authenticate);

// Workspaces user belongs to
router.get('/', BusinessController.listUserWorkspaces);
router.post('/', BusinessController.createWorkspace);

// Current workspace specific operations
router.get('/current', requireTenant, BusinessController.getWorkspaceDetails);
router.patch('/current/settings', requireTenant, requireRoles('Owner'), BusinessController.updateSettings);

// Team membership
router.post('/members/invite', requireTenant, requireRoles('Owner', 'Manager'), BusinessController.inviteMember);
router.patch('/members/:userId/role', requireTenant, requireRoles('Owner'), BusinessController.updateMemberRole);
router.delete('/members/:userId', requireTenant, requireRoles('Owner'), BusinessController.removeMember);

export default router;
