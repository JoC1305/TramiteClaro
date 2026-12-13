import { createClient } from '@supabase/supabase-js';

const configuredUrl = import.meta.env.VITE_SUPABASE_URL;
const configuredKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseMode = import.meta.env.VITE_BACKEND_MODE === 'supabase';
export const supabase = configuredUrl && configuredKey
  ? createClient(configuredUrl, configuredKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : null;

export function requireSupabase() {
  if (!supabase) throw new Error('Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY para usar el backend.');
  return supabase;
}
