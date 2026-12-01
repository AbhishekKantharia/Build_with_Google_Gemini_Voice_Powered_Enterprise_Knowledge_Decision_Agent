import { z } from "zod";
import { registerTool, admin } from "@/lib/tools/registry";

export const createMaintenanceTicketTool = registerTool({
  name: "create_maintenance_ticket",
  description: "Create a maintenance ticket. Requires confirmation before execution.",
  roles: ["operator", "maintenance_engineer", "supervisor", "administrator"],
  requiresConfirmation: true,
  input: z.object({
    equipmentCode: z.string().min(1),
    problemDescription: z.string().min(5),
    priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
    department: z.string().min(1),
    requester: z.string().optional(),
    relevantEvidence: z.array(z.any()).optional().default([]),
    idempotencyKey: z.string().min(8),
  }),
  async execute(input, ctx) {
    const db = admin();
    const { data: existing } = await db
      .from("maintenance_tickets")
      .select("id,ticket_number")
      .eq("organization_id", ctx.organizationId)
      .contains("evidence", [{ idempotencyKey: input.idempotencyKey }])
      .maybeSingle();
    if (existing) return { ticket: existing, deduped: true };

    const { data: eq, error: eqErr } = await db
      .from("equipment")
      .select("id,equipment_code,name,department")
      .eq("organization_id", ctx.organizationId)
      .eq("equipment_code", input.equipmentCode)
      .maybeSingle();
    if (eqErr) throw eqErr;
    if (!eq) throw new Error("EQUIPMENT_NOT_FOUND");

    const { data: ticketNumber, error: numErr } = await db.rpc("next_ticket_number");
    if (numErr) throw numErr;

    const { data, error } = await db
      .from("maintenance_tickets")
      .insert({
        organization_id: ctx.organizationId,
        ticket_number: ticketNumber,
        equipment_id: eq.id,
        requester_id: ctx.userId,
        department: input.department || eq.department,
        problem_description: input.problemDescription,
        priority: input.priority,
        status: "open",
        evidence: [...(input.relevantEvidence ?? []), { idempotencyKey: input.idempotencyKey }],
      })
      .select("id,ticket_number,status,priority,problem_description,created_at")
      .single();
    if (error) throw error;
    return { ticket: data, deduped: false };
  },
});
