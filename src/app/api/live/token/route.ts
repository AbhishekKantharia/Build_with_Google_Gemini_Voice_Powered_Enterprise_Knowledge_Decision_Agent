import { NextResponse } from "next/server";
import { requireMembership } from "@/lib/auth/session";
import { createEphemeralLiveToken } from "@/lib/ai/gemini-live";
import { rateLimit } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit/log";

export async function POST(req: Request) {
  try {
    const { user, membership } = await requireMembership();
    const ip = req.headers.get("x-forwarded-for") ?? "unknown";
    const rl = rateLimit(`live-token:${user.id}`, 20, 60_000);
    if (!rl.ok) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });

    const token = await createEphemeralLiveToken();
    await writeAuditLog({
      organizationId: membership.organization_id,
      userId: user.id,
      action: "live.token.create",
      resourceType: "gemini_live",
      status: "success",
      ipAddress: ip,
    });
    return NextResponse.json(token);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNKNOWN_ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg.includes("FORBIDDEN") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
