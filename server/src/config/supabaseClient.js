import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './env.js';

const env = loadEnv();

export const supabaseAdmin = createClient(
	env.SUPABASE_URL,
	env.SUPABASE_SERVICE_ROLE_KEY,
);
