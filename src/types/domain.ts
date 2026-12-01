export type Role = "operator" | "maintenance_engineer" | "supervisor" | "administrator";

export type Permission =
  | "documents:read"
  | "knowledge:search"
  | "inventory:read"
  | "tickets:create"
  | "work_orders:create"
  | "inventory:update"
  | "documents:manage"
  | "users:manage"
  | "audit:read";

export interface Citation {
  documentId: string;
  documentName: string;
  section?: string;
  page?: number;
  snippet?: string;
  score?: number;
}

export interface ToolResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  auditId?: string;
}
