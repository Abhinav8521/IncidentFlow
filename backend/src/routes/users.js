import { Router } from 'express';
import { listEngineers } from '../controllers/users.js';
import { auth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errors.js';

const router = Router();

router.get('/engineers', auth, requireRole('admin'), asyncHandler(listEngineers));

export default router;
