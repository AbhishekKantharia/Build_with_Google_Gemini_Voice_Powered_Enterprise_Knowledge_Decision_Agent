import { createClient } from "@/lib/supabase/server";


type WorkOrderRow = {
  work_order_number: string;
  status: string;
  priority: string;
  maintenance_task: string;
  assigned_team: string | null;
  created_at: string;
  equipment: { equipment_code: string; name: string } | null;
};

export default async function WorkOrdersPage() {
  const supabase = await createClient().catch(() => null);
  let rows: WorkOrderRow[] = [];
  let error: string | null = null;
  if (supabase) {
    const { data, error: err } = await supabase
      .from("work_orders")
      .select("work_order_number,status,priority,maintenance_task,assigned_team,created_at,equipment:equipment_id(equipment_code,name)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (err) error = err.message;
    else rows = (data ?? []) as unknown as WorkOrderRow[];
  } else error = "Supabase not configured.";
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Work Orders</h1>
      <p className="mt-1 text-sm text-slate-400">Confirmed, authorized work-order creation is recorded with audit logs.</p>
      {error && <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">{error}</p>}
      <div className="mt-6 overflow-x-auto rounded-xl border border-white/10">
        <table className="min-w-full text-sm">
          <thead className="bg-white/5 text-left text-slate-300"><tr><th className="p-3">WO</th><th className="p-3">Equipment</th><th className="p-3">Task</th><th className="p-3">Team</th><th className="p-3">Status</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.work_order_number} className="border-t border-white/10">
                <td className="p-3 font-medium">{r.work_order_number}</td>
                <td className="p-3">{r.equipment?.equipment_code}</td>
                <td className="p-3">{r.maintenance_task}</td>
                <td className="p-3">{r.assigned_team || "—"}</td>
                <td className="p-3">{r.status}</td>
              </tr>
            ))}
            {!rows.length && <tr><td className="p-3 text-slate-400" colSpan={5}>No work orders visible.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
