import { supabaseAdmin } from '../config/supabaseClient.js';

export function requireAuth() {
	return async (req, res, next) => {
		try {
			const authHeader = req.headers.authorization || '';
			const [scheme, token] = authHeader.split(' ');

			if (scheme !== 'Bearer' || !token) {
				return res.status(401).json({ error: 'Unauthorized' });
			}

			const { data, error } = await supabaseAdmin.auth.getUser(token);

			if (error || !data?.user) {
				return res.status(401).json({ error: 'Invalid or expired token' });
			}

			const user = data.user;
			req.user = {
				id: user.id,
				email: user.email,
				role: user.role || 'user',
			};

			return next();
		} catch (err) {
			return next(err);
		}
	};
}
