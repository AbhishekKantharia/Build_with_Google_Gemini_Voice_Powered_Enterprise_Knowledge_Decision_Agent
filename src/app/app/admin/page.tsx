import { createClient } from "@/lib/supabase/server";


type AuditRow = {
  created_at: string;
  action: string;
  resource_type: string;
  tool_name: string | null;
  status: string;
  error_message: string | null;
};

export default async function AdminPage() {
  const supabase = await createClient().catch(() => null);
  let audits: AuditRow[] = [];
  let error: string | null = null;
  if (supabase) {
    const { data, error: err } = await supabase
      .from("audit_logs")
      .select("created_at,action,resource_type,tool_name,status,error_message")
      .order("created_at", { ascending: false })
      .limit(50);
    if (err) error = err.message;
    else audits = (data ?? []) as AuditRow[];
  } else {
    error = "Supabase not configured.";
  }

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Admin Dashboard</h1>
      <p className="mt-1 text-sm text-slate-400">Users/roles/documents/system config management should be wired to Supabase Auth + RLS-protected tables. Audit log preview below.</p>
      {error && <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">{error}</p>}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="glass rounded-xl p-4"><p className="font-medium">Users & Roles</p><p className="mt-1 text-sm text-slate-400">Manage via Supabase Auth + organization_members. Role-based access enforced server-side.</p></div>
        <div className="glass rounded-xl p-4"><p className="font-medium">Documents</p><p className="mt-1 text-sm text-slate-400">Upload/reprocess/archive via ingestion pipeline (to be completed with storage + embeddings).</p></div>
        <div className="glass rounded-xl p-4"><p className="font-medium">System Config</p><p className="mt-1 text-sm text-slate-400">Env-driven config, model selection, and demo mode flags. No secrets in client.</p></div>
      </div>
      <div className="mt-6 overflow-x-auto rounded-xl border border-white/10">
        <table className="min-w-full text-sm">
          <thead className="bg-white/5 text-left text-slate-300"><tr><th className="p-3">Time</th><th className="p-3">Action</th><th className="p-3">Resource</th><th className="p-3">Tool</th><th className="p-3">Status</th></tr></thead>
          <tbody>
            {audits.map((a, i) => (
              <tr key={`${a.created_at}-${i}`} className="border-t border-white/10">
                <td className="p-3">{new Date(a.created_at).toLocaleString()}</td>
                <td className="p-3">{a.action}</td>
                <td className="p-3">{a.resource_type}</td>
                <td className="p-3">{a.tool_name || "—"}</td>
                <td className="p-3">{a.status}</td>
              </tr>
            ))}
            {!audits.length && <tr><td className="p-3 text-slate-400" colSpan={5}>No audit records visible.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
