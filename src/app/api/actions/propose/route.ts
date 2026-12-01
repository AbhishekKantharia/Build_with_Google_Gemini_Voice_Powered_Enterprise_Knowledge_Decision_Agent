import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/session";
import { getTool } from "@/lib/tools";
import { createAdminClient } from "@/lib/supabase/admin";
import "@/lib/tools";

const schema = z.object({
  name: z.string().min(1),
  input: z.record(z.string(), z.unknown()),
  readbackText: z.string().optional(),
  conversationId: z.string().uuid().optional(),
});

export async function POST(req: Request) {
  try {
    const { user, membership } = await requireMembership();
    const body = schema.parse(await req.json());
    const tool = getTool(body.name);
    if (!tool) return NextResponse.json({ error: "UNKNOWN_TOOL" }, { status: 400 });
    if (!tool.requiresConfirmation) return NextResponse.json({ error: "TOOL_DOES_NOT_REQUIRE_CONFIRMATION" }, { status: 400 });

    const parsed = tool.input.safeParse(body.input);
    if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });

    const idempotencyKey = String((parsed.data as Record<string, unknown>).idempotencyKey || crypto.randomUUID());
    const db = createAdminClient();
    const { data, error } = await db.from("action_confirmations").insert({
      organization_id: membership.organization_id,
      user_id: user.id,
      conversation_id: body.conversationId ?? null,
      tool_name: body.name,
      proposed_input: parsed.data,
      readback_text: body.readbackText ?? null,
      status: "pending",
      idempotency_key: idempotencyKey,
    }).select("id,tool_name,proposed_input,readback_text,status,idempotency_key,created_at").single();
    if (error) throw error;
    return NextResponse.json({ ok: true, confirmation: data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNKNOWN_ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg.includes("FORBIDDEN") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
