import { z } from "zod";
import { registerTool, admin } from "@/lib/tools/registry";

export const createWorkOrderTool = registerTool({
  name: "create_work_order",
  description: "Create a maintenance work order. Requires confirmation.",
  roles: ["maintenance_engineer", "supervisor", "administrator"],
  requiresConfirmation: true,
  input: z.object({
    equipmentCode: z.string().min(1),
    maintenanceTask: z.string().min(3),
    priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
    assignedTeam: z.string().min(1),
    requiredSpareParts: z.array(z.object({ partNumber: z.string(), quantity: z.number().int().positive() })).default([]),
    referenceTicketNumber: z.string().optional(),
    idempotencyKey: z.string().min(8),
  }),
  async execute(input, ctx) {
    const db = admin();
    const { data: existing } = await db.from("action_confirmations")
      .select("result")
      .eq("organization_id", ctx.organizationId)
      .eq("idempotency_key", input.idempotencyKey)
      .eq("status", "executed")
      .maybeSingle();
    if (existing?.result?.workOrder) return { workOrder: existing.result.workOrder, deduped: true };

    const { data: eq, error: eqErr } = await db.from("equipment")
      .select("id,equipment_code").eq("organization_id", ctx.organizationId).eq("equipment_code", input.equipmentCode).maybeSingle();
    if (eqErr) throw eqErr;
    if (!eq) throw new Error("EQUIPMENT_NOT_FOUND");

    let ticketId: string | null = null;
    if (input.referenceTicketNumber) {
      const { data: t } = await db.from("maintenance_tickets").select("id").eq("organization_id", ctx.organizationId).eq("ticket_number", input.referenceTicketNumber).maybeSingle();
      ticketId = t?.id ?? null;
    }

    const { data: won, error: nErr } = await db.rpc("next_work_order_number");
    if (nErr) throw nErr;
    const { data, error } = await db.from("work_orders").insert({
      organization_id: ctx.organizationId,
      work_order_number: won,
      ticket_id: ticketId,
      equipment_id: eq.id,
      maintenance_task: input.maintenanceTask,
      priority: input.priority,
      assigned_team: input.assignedTeam,
      required_spare_parts: input.requiredSpareParts,
      status: "draft",
      created_by: ctx.userId,
    }).select("id,work_order_number,status,priority,maintenance_task,assigned_team,created_at").single();
    if (error) throw error;
    return { workOrder: data, deduped: false };
  },
});
