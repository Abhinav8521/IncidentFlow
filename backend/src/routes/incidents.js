import { Router } from 'express';
import * as incidentsController from '../controllers/incidents.js';
import { auth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errors.js';

const router = Router();

router.use(auth);

router.get('/', asyncHandler(incidentsController.list));
router.post('/', requireRole('employee'), asyncHandler(incidentsController.create));
router.get('/:id', asyncHandler(incidentsController.detail));
router.patch('/:id', asyncHandler(incidentsController.update));
router.delete('/:id', asyncHandler(incidentsController.remove));
router.patch('/:id/assign', requireRole('admin'), asyncHandler(incidentsController.assign));
router.patch('/:id/status', asyncHandler(incidentsController.updateStatus));
router.post('/:id/comments', asyncHandler(incidentsController.addComment));

export default router;
