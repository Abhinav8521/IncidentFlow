import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, me, register } from '../controllers/auth.js';
import { auth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errors.js';

const router = Router();

const authAttemptLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'Too many authentication attempts. Please try again in a minute.' },
});

router.post('/register', authAttemptLimiter, asyncHandler(register));
router.post('/login', authAttemptLimiter, asyncHandler(login));
router.get('/me', auth, me);

export default router;
