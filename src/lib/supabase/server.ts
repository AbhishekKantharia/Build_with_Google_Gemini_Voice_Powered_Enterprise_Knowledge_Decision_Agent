import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getEnv, getSupabaseBrowserKey } from "@/lib/env";

export async function createClient() {
  const env = getEnv();
  const key = getSupabaseBrowserKey();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !key) {
    throw new Error("Supabase server env is not configured");
  }
  const cookieStore = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from Server Component; middleware handles refresh.
        }
      },
    },
  });
}
