import { z } from "zod";
import { registerTool, admin } from "@/lib/tools/registry";

export const logMachineFaultTool = registerTool({
  name: "log_machine_fault",
  description: "Record a machine fault. Requires confirmation.",
  roles: ["operator", "maintenance_engineer", "supervisor", "administrator"],
  requiresConfirmation: true,
  input: z.object({
    equipmentCode: z.string().min(1),
    faultCategory: z.string().min(2),
    description: z.string().min(3),
    severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
    timestamp: z.string().datetime().optional(),
    idempotencyKey: z.string().min(8),
  }),
  async execute(input, ctx) {
    const db = admin();
    const { data: existing } = await db.from("action_confirmations")
      .select("result").eq("organization_id", ctx.organizationId).eq("idempotency_key", input.idempotencyKey).eq("status","executed").maybeSingle();
    if (existing?.result?.fault) return { fault: existing.result.fault, deduped: true };

    const { data: eq, error: eqErr } = await db.from("equipment").select("id").eq("organization_id", ctx.organizationId).eq("equipment_code", input.equipmentCode).maybeSingle();
    if (eqErr) throw eqErr;
    if (!eq) throw new Error("EQUIPMENT_NOT_FOUND");

    const { data, error } = await db.from("machine_faults").insert({
      organization_id: ctx.organizationId,
      equipment_id: eq.id,
      fault_category: input.faultCategory,
      description: input.description,
      severity: input.severity,
      occurred_at: input.timestamp ?? new Date().toISOString(),
      reported_by: ctx.userId,
    }).select("id,fault_category,severity,description,occurred_at").single();
    if (error) throw error;
    return { fault: data, deduped: false };
  },
});
