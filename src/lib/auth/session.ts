import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type AppRole = "operator" | "maintenance_engineer" | "supervisor" | "administrator";

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function getUserMembership(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("organization_members")
    .select("organization_id, role, is_active, organizations(id,name,slug)")
    .eq("user_id", userId)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function requireMembership() {
  const user = await requireUser();
  const membership = await getUserMembership(user.id);
  if (!membership) throw new Error("FORBIDDEN_NO_ORG");
  return { user, membership };
}

export function hasRole(role: AppRole, allowed: AppRole[]) {
  return allowed.includes(role);
}
