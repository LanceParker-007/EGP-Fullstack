import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

export const authRouter = Router();

// GET /api/auth/me - returns the authenticated user
authRouter.get('/me', requireAuth(), (req, res) => {
	res.json({ user: req.user });
});
