import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  // Export a null client when not configured — callers should check.
  // This avoids throwing at import time in environments where Supabase isn't used.
  export const supabase = null as any;
} else {
  export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { headers: { "x-upsert": "true" } },
  });
}
