import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

export const SOLOS_BUCKET = 'solos';
export const ADMIN_EMAIL = 'rivera.armando997@gmail.com';
