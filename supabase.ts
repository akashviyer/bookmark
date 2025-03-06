import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

console.log('Supabase URL:', SUPABASE_URL);
console.log('Supabase Anon Key:', SUPABASE_KEY ? 'Loaded' : 'Missing!');

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: true,   // ✅ Ensures users stay logged in after refresh
      autoRefreshToken: true, // ✅ Automatically refreshes the session
      detectSessionInUrl: true, // ✅ Detects and extracts authentication session from the URL
    },
  });
  
