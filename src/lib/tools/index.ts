import { searchKnowledgeTool } from "./impl/search_knowledge";
import { checkInventoryTool } from "./impl/check_inventory";
import { createMaintenanceTicketTool } from "./impl/create_maintenance_ticket";
import { createWorkOrderTool } from "./impl/create_work_order";
import { logMachineFaultTool } from "./impl/log_machine_fault";
import { getTicketStatusTool } from "./impl/get_ticket_status";
import { getEquipmentHistoryTool } from "./impl/get_equipment_history";

export const tools = [
  searchKnowledgeTool,
  checkInventoryTool,
  createMaintenanceTicketTool,
  createWorkOrderTool,
  logMachineFaultTool,
  getTicketStatusTool,
  getEquipmentHistoryTool,
];

export { executeTool, getTool, listTools } from "./registry";
