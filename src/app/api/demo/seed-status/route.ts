import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseServiceEnv } from "@/lib/env";

export async function GET() {
  if (!hasSupabaseServiceEnv()) return NextResponse.json({ configured: false });
  const db = createAdminClient();
  const [orgs, equipment, docs, tickets, inventory] = await Promise.all([
    db.from("organizations").select("id", { count: "exact", head: true }),
    db.from("equipment").select("id", { count: "exact", head: true }),
    db.from("documents").select("id", { count: "exact", head: true }),
    db.from("maintenance_tickets").select("id", { count: "exact", head: true }),
    db.from("inventory_items").select("id", { count: "exact", head: true }),
  ]);
  return NextResponse.json({
    configured: true,
    counts: {
      organizations: orgs.count ?? 0,
      equipment: equipment.count ?? 0,
      documents: docs.count ?? 0,
      tickets: tickets.count ?? 0,
      inventory: inventory.count ?? 0,
    },
  });
}
