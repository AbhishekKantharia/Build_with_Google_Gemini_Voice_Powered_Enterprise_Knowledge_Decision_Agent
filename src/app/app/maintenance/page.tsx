import { createClient } from "@/lib/supabase/server";


type TicketRow = {
  ticket_number: string;
  priority: string;
  status: string;
  problem_description: string;
  department: string | null;
  created_at: string;
  equipment: { equipment_code: string; name: string } | null;
};

export default async function MaintenancePage() {
  const supabase = await createClient().catch(() => null);
  let tickets: TicketRow[] = [];
  let error: string | null = null;
  if (supabase) {
    const { data, error: err } = await supabase
      .from("maintenance_tickets")
      .select("ticket_number,priority,status,problem_description,department,created_at,equipment:equipment_id(equipment_code,name)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (err) error = err.message;
    else tickets = (data ?? []) as unknown as TicketRow[];
  } else error = "Supabase not configured.";
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Maintenance Dashboard</h1>
      <p className="mt-1 text-sm text-slate-400">Tickets created through UI/agent are persisted in PostgreSQL with audit trail.</p>
      {error && <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">{error}</p>}
      <div className="mt-6 overflow-x-auto rounded-xl border border-white/10">
        <table className="min-w-full text-sm">
          <thead className="bg-white/5 text-left text-slate-300"><tr><th className="p-3">Ticket</th><th className="p-3">Equipment</th><th className="p-3">Priority</th><th className="p-3">Status</th><th className="p-3">Problem</th></tr></thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.ticket_number} className="border-t border-white/10">
                <td className="p-3 font-medium">{t.ticket_number}</td>
                <td className="p-3">{t.equipment?.equipment_code} {t.equipment?.name}</td>
                <td className="p-3">{t.priority}</td>
                <td className="p-3">{t.status}</td>
                <td className="p-3 text-slate-300">{t.problem_description}</td>
              </tr>
            ))}
            {!tickets.length && <tr><td className="p-3 text-slate-400" colSpan={5}>No tickets visible.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
