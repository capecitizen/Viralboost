import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// null when .env is missing, so the app can show setup help instead of crashing
export const supabase = url && anonKey ? createClient(url, anonKey) : null
