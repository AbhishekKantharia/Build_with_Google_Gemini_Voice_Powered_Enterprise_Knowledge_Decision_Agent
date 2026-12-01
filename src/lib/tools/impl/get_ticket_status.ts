import { z } from "zod";
import { registerTool, admin } from "@/lib/tools/registry";

export const getTicketStatusTool = registerTool({
  name: "get_ticket_status",
  description: "Retrieve the status of an existing maintenance ticket.",
  roles: ["operator", "maintenance_engineer", "supervisor", "administrator"],
  requiresConfirmation: false,
  input: z.object({ ticketNumber: z.string().min(1) }),
  async execute(input, ctx) {
    const db = admin();
    const { data, error } = await db
      .from("maintenance_tickets")
      .select("id,ticket_number,status,priority,problem_description,department,created_at,updated_at,equipment:equipment_id(equipment_code,name)")
      .eq("organization_id", ctx.organizationId)
      .eq("ticket_number", input.ticketNumber)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error("TICKET_NOT_FOUND");
    return { ticket: data };
  },
});
