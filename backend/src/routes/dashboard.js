import { Router } from 'express';
import { stats } from '../controllers/incidents.js';
import { auth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errors.js';

const router = Router();

router.get('/stats', auth, asyncHandler(stats));

export default router;
