import { z } from "zod";

const serverSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_NAME: z.string().default("Kaarya AI"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_SECRET_KEY: z.string().min(1).optional(),
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_LIVE_MODEL: z.string().default("gemini-2.5-flash-native-audio-preview-12-2025"),
  GEMINI_EMBEDDING_MODEL: z.string().default("text-embedding-004"),
  NEXT_PUBLIC_DEMO_MODE: z.string().optional(),
});

type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | null = null;

export function getEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Invalid environment variables", parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment configuration");
  }
  cached = parsed.data;
  return cached;
}

export function getSupabaseBrowserKey() {
  const env = getEnv();
  return env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

export function getSupabaseServiceKey() {
  const env = getEnv();
  return env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
}

export function hasSupabaseEnv() {
  const env = getEnv();
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && getSupabaseBrowserKey());
}

export function hasSupabaseServiceEnv() {
  const env = getEnv();
  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && getSupabaseServiceKey());
}

export function hasGeminiEnv() {
  return Boolean(getEnv().GEMINI_API_KEY);
}

export function isDemoMode() {
  return getEnv().NEXT_PUBLIC_DEMO_MODE === "true";
}
