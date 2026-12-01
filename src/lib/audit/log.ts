import { createAdminClient } from "@/lib/supabase/admin";

export async function writeAuditLog(entry: {
  organizationId: string;
  userId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  toolName?: string | null;
  input?: unknown;
  output?: unknown;
  status: "success" | "failure" | "denied" | "pending";
  errorMessage?: string | null;
  ipAddress?: string | null;
}) {
  const admin = createAdminClient();
  const { error } = await admin.from("audit_logs").insert({
    organization_id: entry.organizationId,
    user_id: entry.userId ?? null,
    action: entry.action,
    resource_type: entry.resourceType,
    resource_id: entry.resourceId ?? null,
    tool_name: entry.toolName ?? null,
    input: entry.input ?? null,
    output: entry.output ?? null,
    status: entry.status,
    error_message: entry.errorMessage ?? null,
    ip_address: entry.ipAddress ?? null,
  });
  if (error) console.error("audit log insert failed", error);
}
