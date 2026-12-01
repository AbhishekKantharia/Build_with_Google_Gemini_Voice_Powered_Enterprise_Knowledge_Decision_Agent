import { createBrowserClient } from "@supabase/ssr";
import { getEnv, getSupabaseBrowserKey } from "@/lib/env";

export function createClient() {
  const env = getEnv();
  const key = getSupabaseBrowserKey();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !key) {
    throw new Error("Supabase browser env is not configured");
  }
  return createBrowserClient(env.NEXT_PUBLIC_SUPABASE_URL, key);
}
