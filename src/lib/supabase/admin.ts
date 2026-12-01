import { createClient } from "@supabase/supabase-js";
import { getEnv, getSupabaseServiceKey } from "@/lib/env";

export function createAdminClient() {
  const env = getEnv();
  const key = getSupabaseServiceKey();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !key) {
    throw new Error("Supabase service env is not configured");
  }
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
