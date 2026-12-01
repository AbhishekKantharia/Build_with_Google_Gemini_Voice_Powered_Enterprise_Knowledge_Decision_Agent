import { NextResponse } from "next/server";
import { hasGeminiEnv, hasSupabaseEnv } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    name: "Kaarya AI",
    timestamp: new Date().toISOString(),
    checks: {
      supabaseConfigured: hasSupabaseEnv(),
      geminiConfigured: hasGeminiEnv(),
    },
  });
}
