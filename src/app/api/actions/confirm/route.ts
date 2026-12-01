import { NextResponse } from "next/server";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { executeTool, getTool } from "@/lib/tools";
import "@/lib/tools";

const schema = z.object({
  confirmationId: z.string().uuid(),
  approved: z.boolean(),
  confirmationPhrase: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const { user, membership } = await requireMembership();
    const body = schema.parse(await req.json());
    const db = createAdminClient();
    const { data: conf, error } = await db.from("action_confirmations")
      .select("*")
      .eq("id", body.confirmationId)
      .eq("organization_id", membership.organization_id)
      .maybeSingle();
    if (error) throw error;
    if (!conf) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    if (conf.user_id !== user.id && !["administrator", "supervisor"].includes(membership.role)) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }
    if (conf.status === "executed") return NextResponse.json({ ok: true, confirmation: conf, result: conf.result, deduped: true });
    if (!body.approved) {
      const { data: updated } = await db.from("action_confirmations").update({ status: "rejected", confirmation_phrase: body.confirmationPhrase ?? null }).eq("id", conf.id).select("*").single();
      return NextResponse.json({ ok: true, confirmation: updated, cancelled: true });
    }

    await db.from("action_confirmations").update({ status: "confirmed", confirmed_at: new Date().toISOString(), confirmation_phrase: body.confirmationPhrase ?? null }).eq("id", conf.id);
    const tool = getTool(conf.tool_name);
    if (!tool) return NextResponse.json({ error: "UNKNOWN_TOOL" }, { status: 400 });

    const result = await executeTool(conf.tool_name, conf.proposed_input, {
      organizationId: membership.organization_id,
      userId: user.id,
      role: membership.role,
      ipAddress: req.headers.get("x-forwarded-for"),
    });

    const { data: updated } = await db.from("action_confirmations").update({
      status: "executed",
      executed_at: new Date().toISOString(),
      result,
    }).eq("id", conf.id).select("*").single();

    return NextResponse.json({ ok: true, confirmation: updated, result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNKNOWN_ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg.includes("FORBIDDEN") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
