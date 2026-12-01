import { z } from "zod";
import { registerTool, admin } from "@/lib/tools/registry";

export const getEquipmentHistoryTool = registerTool({
  name: "get_equipment_history",
  description: "Retrieve relevant previous maintenance events for equipment.",
  roles: ["operator", "maintenance_engineer", "supervisor", "administrator"],
  requiresConfirmation: false,
  input: z.object({ equipmentCode: z.string().min(1), limit: z.number().int().min(1).max(20).default(10) }),
  async execute(input, ctx) {
    const db = admin();
    const { data: eq, error: eqErr } = await db
      .from("equipment")
      .select("id,equipment_code,name")
      .eq("organization_id", ctx.organizationId)
      .eq("equipment_code", input.equipmentCode)
      .maybeSingle();
    if (eqErr) throw eqErr;
    if (!eq) throw new Error("EQUIPMENT_NOT_FOUND");

    const [tickets, faults, workOrders] = await Promise.all([
      db.from("maintenance_tickets").select("ticket_number,status,priority,problem_description,created_at").eq("organization_id", ctx.organizationId).eq("equipment_id", eq.id).order("created_at", { ascending: false }).limit(input.limit),
      db.from("machine_faults").select("fault_category,severity,description,occurred_at").eq("organization_id", ctx.organizationId).eq("equipment_id", eq.id).order("occurred_at", { ascending: false }).limit(input.limit),
      db.from("work_orders").select("work_order_number,status,priority,maintenance_task,created_at").eq("organization_id", ctx.organizationId).eq("equipment_id", eq.id).order("created_at", { ascending: false }).limit(input.limit),
    ]);
    if (tickets.error) throw tickets.error;
    if (faults.error) throw faults.error;
    if (workOrders.error) throw workOrders.error;
    return { equipment: eq, tickets: tickets.data ?? [], faults: faults.data ?? [], workOrders: workOrders.data ?? [] };
  },
});
