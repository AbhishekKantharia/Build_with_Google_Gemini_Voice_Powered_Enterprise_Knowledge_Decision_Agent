import { NextResponse } from "next/server";
import { requireMembership } from "@/lib/auth/session";
import { executeTool, getTool, listTools } from "@/lib/tools";
import "@/lib/tools"; // ensure registration

export async function GET() {
  try {
    await requireMembership();
    return NextResponse.json({ tools: listTools() });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNKNOWN_ERROR";
    return NextResponse.json({ error: msg }, { status: msg === "UNAUTHORIZED" ? 401 : 403 });
  }
}

export async function POST(req: Request) {
  try {
    const { user, membership } = await requireMembership();
    const body = await req.json();
    const name = String(body?.name || "");
    const input = body?.input ?? {};
    const tool = getTool(name);
    if (!tool) return NextResponse.json({ error: "UNKNOWN_TOOL" }, { status: 400 });
    if (tool.requiresConfirmation) {
      return NextResponse.json({ error: "CONFIRMATION_REQUIRED" }, { status: 409 });
    }
    const data = await executeTool(name, input, {
      organizationId: membership.organization_id,
      userId: user.id,
      role: membership.role,
      ipAddress: req.headers.get("x-forwarded-for"),
    });
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNKNOWN_ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : msg.includes("FORBIDDEN") ? 403 : msg === "INVALID_INPUT" ? 400 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
