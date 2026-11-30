import { createClient } from '@supabase/supabase-js';
import type { Database } from '@trce/shared';
import { env } from '../env.js';

export const supabaseAdmin = createClient<Database>(
  env.SUPABASE_URL,
  env.SUPABASE_SECRET_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);
