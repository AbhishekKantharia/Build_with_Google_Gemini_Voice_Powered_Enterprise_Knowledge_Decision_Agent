import { z } from "zod";
import { registerTool, admin } from "@/lib/tools/registry";

export const checkInventoryTool = registerTool({
  name: "check_inventory",
  description: "Check spare-parts inventory. Read-only.",
  roles: ["operator", "maintenance_engineer", "supervisor", "administrator"],
  requiresConfirmation: false,
  input: z.object({
    partNumber: z.string().optional(),
    partName: z.string().optional(),
    warehouseId: z.string().uuid().optional(),
  }).refine((v) => v.partNumber || v.partName, { message: "partNumber or partName required" }),
  async execute(input, ctx) {
    const db = admin();
    let q = db
      .from("inventory_items")
      .select("id,part_number,part_name,available_quantity,reserved_quantity,last_updated_at,warehouse_id,warehouses(name,location)")
      .eq("organization_id", ctx.organizationId);
    if (input.warehouseId) q = q.eq("warehouse_id", input.warehouseId);
    if (input.partNumber) q = q.ilike("part_number", `%${input.partNumber}%`);
    if (input.partName) q = q.ilike("part_name", `%${input.partName}%`);
    const { data, error } = await q.limit(20);
    if (error) throw error;
    return { items: data ?? [] };
  },
});
