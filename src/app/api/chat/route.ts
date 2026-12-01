import { NextResponse } from "next/server";
import { z } from "zod";
import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";
import { requireMembership } from "@/lib/auth/session";
import { getEnv, hasGeminiEnv } from "@/lib/env";
import { executeTool, getTool } from "@/lib/tools/registry";
import { rateLimit } from "@/lib/rate-limit";
import "@/lib/tools";

const schema = z.object({
  message: z.string().min(1),
  language: z.string().optional().default("hinglish"),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string() })).optional().default([]),
});

const declarations: FunctionDeclaration[] = [
  { name: "search_knowledge", description: "Search enterprise knowledge base", parameters: { type: Type.OBJECT, properties: { query: { type: Type.STRING }, limit: { type: Type.NUMBER } }, required: ["query"] } },
  { name: "check_inventory", description: "Check inventory for a part/equipment", parameters: { type: Type.OBJECT, properties: { partNumber: { type: Type.STRING }, partName: { type: Type.STRING }, equipmentCode: { type: Type.STRING } } } },
  { name: "get_ticket_status", description: "Get maintenance ticket status", parameters: { type: Type.OBJECT, properties: { ticketNumber: { type: Type.STRING } }, required: ["ticketNumber"] } },
  { name: "get_equipment_history", description: "Get equipment maintenance/history", parameters: { type: Type.OBJECT, properties: { equipmentCode: { type: Type.STRING }, limit: { type: Type.NUMBER } }, required: ["equipmentCode"] } },
  { name: "create_maintenance_ticket", description: "Propose creating maintenance ticket. Requires confirmation.", parameters: { type: Type.OBJECT, properties: { equipmentCode: { type: Type.STRING }, problemDescription: { type: Type.STRING }, priority: { type: Type.STRING }, department: { type: Type.STRING }, idempotencyKey: { type: Type.STRING } }, required: ["equipmentCode", "problemDescription", "department", "idempotencyKey"] } },
  { name: "create_work_order", description: "Propose creating work order. Requires confirmation.", parameters: { type: Type.OBJECT, properties: { equipmentCode: { type: Type.STRING }, maintenanceTask: { type: Type.STRING }, assignedTeam: { type: Type.STRING }, priority: { type: Type.STRING }, idempotencyKey: { type: Type.STRING } }, required: ["equipmentCode", "maintenanceTask", "idempotencyKey"] } },
  { name: "log_machine_fault", description: "Propose logging machine fault. Requires confirmation.", parameters: { type: Type.OBJECT, properties: { equipmentCode: { type: Type.STRING }, faultDescription: { type: Type.STRING }, severity: { type: Type.STRING }, idempotencyKey: { type: Type.STRING } }, required: ["equipmentCode", "faultDescription", "idempotencyKey"] } },
];

export async function POST(req: Request) {
  try {
    const { user, membership } = await requireMembership();
    const rl = rateLimit(`chat:${user.id}`, 30, 60_000);
    if (!rl.ok) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
    if (!hasGeminiEnv()) return NextResponse.json({ error: "GEMINI_NOT_CONFIGURED" }, { status: 503 });

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "INVALID_INPUT", details: parsed.error.flatten() }, { status: 400 });
    const { message, language, history } = parsed.data;

    const env = getEnv();
    const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY! });
    const contents = [
      ...history.map((h) => ({ role: h.role === "assistant" ? "model" : "user", parts: [{ text: h.text }] })),
      { role: "user" as const, parts: [{ text: message }] },
    ];

    const systemInstruction = `You are Kaarya AI, an enterprise knowledge and decision agent. Respond in ${language}. Support Hinglish/code-switching. Use tools for factual operational data. Never fabricate IDs, stock, ticket status, or citations. For write actions (create_maintenance_ticket, create_work_order, log_machine_fault), do NOT execute directly; instead call the tool only after user intent is clear and then tell the user confirmation is required - but in this API, write tools will be returned as proposals. When you receive tool results, ground your answer in them and cite sources where available. If data is missing, say so clearly.`;

    let response = await ai.models.generateContent({
      model: env.GEMINI_LIVE_MODEL.replace("native-audio-preview-12-2025", "flash").includes("gemini") ? "gemini-2.5-flash" : "gemini-2.5-flash",
      contents,
      config: { systemInstruction, tools: [{ functionDeclarations: declarations }] },
    });

    const ctx = { organizationId: membership.organization_id, userId: user.id, role: membership.role, ipAddress: req.headers.get("x-forwarded-for") };
    const proposals: Array<{ name: string; input: Record<string, unknown> }> = [];

    for (let i = 0; i < 4; i++) {
      const calls = response.functionCalls ?? [];
      if (!calls.length) break;
      const toolResponses = [];
      for (const call of calls) {
        const name = call.name || "";
        const args = (call.args || {}) as Record<string, unknown>;
        const tool = getTool(name);
        if (!tool) {
          toolResponses.push({ functionResponse: { name, response: { error: "UNKNOWN_TOOL" } } });
          continue;
        }
        if (tool.requiresConfirmation) {
          proposals.push({ name, input: args });
          toolResponses.push({ functionResponse: { name, response: { status: "confirmation_required", input: args } } });
          continue;
        }
        try {
          const data = await executeTool(name, args, ctx);
          toolResponses.push({ functionResponse: { name, response: { ok: true, data } } });
        } catch (e) {
          toolResponses.push({ functionResponse: { name, response: { error: e instanceof Error ? e.message : "TOOL_ERROR" } } });
        }
      }
      contents.push({ role: "model", parts: (response.candidates?.[0]?.content?.parts || []) as unknown[] } as { role: "model"; parts: { text: string }[] });
      contents.push({ role: "user", parts: toolResponses as unknown[] } as { role: "user"; parts: { text: string }[] });
      response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: { systemInstruction, tools: [{ functionDeclarations: declarations }] },
      });
    }

    const text = response.text || "I could not generate a response from available data.";
    return NextResponse.json({ text, proposals });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNKNOWN_ERROR";
    const status = msg === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
