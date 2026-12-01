import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/audit/log";
import { AppRole, hasRole } from "@/lib/auth/session";

export type ToolContext = {
  organizationId: string;
  userId: string;
  role: AppRole;
  ipAddress?: string | null;
};

type ToolDef<TIn extends z.ZodTypeAny, TOut> = {
  name: string;
  description: string;
  input: TIn;
  roles: AppRole[];
  requiresConfirmation: boolean;
  execute: (input: z.infer<TIn>, ctx: ToolContext) => Promise<TOut>;
};

const registry = new Map<string, ToolDef<z.ZodTypeAny, unknown>>();

export function registerTool<TIn extends z.ZodTypeAny, TOut>(def: ToolDef<TIn, TOut>) {
  registry.set(def.name, def);
  return def;
}

export function getTool(name: string) {
  return registry.get(name);
}

export function listTools() {
  return Array.from(registry.values()).map((t) => ({
    name: t.name,
    description: t.description,
    requiresConfirmation: t.requiresConfirmation,
    roles: t.roles,
  }));
}

export async function executeTool(name: string, rawInput: unknown, ctx: ToolContext) {
  const tool = registry.get(name);
  if (!tool) throw new Error(`Unknown tool: ${name}`);
  if (!hasRole(ctx.role, tool.roles)) {
    await writeAuditLog({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      action: "tool.execute",
      resourceType: "tool",
      toolName: name,
      input: rawInput,
      status: "denied",
      errorMessage: "FORBIDDEN",
      ipAddress: ctx.ipAddress,
    });
    throw new Error("FORBIDDEN");
  }
  const parsed = tool.input.safeParse(rawInput);
  if (!parsed.success) {
    await writeAuditLog({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      action: "tool.validate",
      resourceType: "tool",
      toolName: name,
      input: rawInput,
      status: "failure",
      errorMessage: parsed.error.message,
      ipAddress: ctx.ipAddress,
    });
    throw new Error("INVALID_INPUT");
  }

  try {
    const data = await tool.execute(parsed.data, ctx);
    await writeAuditLog({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      action: "tool.execute",
      resourceType: "tool",
      toolName: name,
      input: parsed.data,
      output: data,
      status: "success",
      ipAddress: ctx.ipAddress,
    });
    return data;
  } catch (err) {
    await writeAuditLog({
      organizationId: ctx.organizationId,
      userId: ctx.userId,
      action: "tool.execute",
      resourceType: "tool",
      toolName: name,
      input: parsed.data,
      status: "failure",
      errorMessage: err instanceof Error ? err.message : "UNKNOWN_ERROR",
      ipAddress: ctx.ipAddress,
    });
    throw err;
  }
}

export function admin() {
  return createAdminClient();
}
