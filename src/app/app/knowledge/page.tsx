import { createClient } from "@/lib/supabase/server";
import { UploadDocumentForm } from "@/components/knowledge/UploadDocumentForm";

export const dynamic = "force-dynamic";

type DocRow = { id: string; name: string; document_type: string; language: string; department: string | null; status: string; created_at: string; error_message: string | null };

export default async function KnowledgePage() {
  const supabase = await createClient().catch(() => null);
  let docs: DocRow[] = [];
  let error: string | null = null;
  if (supabase) {
    const { data, error: err } = await supabase.from("documents").select("id,name,document_type,language,department,status,created_at,error_message").order("created_at", { ascending: false }).limit(50);
    if (err) error = err.message; else docs = (data ?? []) as DocRow[];
  } else {
    error = "Supabase not configured.";
  }

  return (
    <main className="p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Knowledge Explorer</h1>
          <p className="mt-1 text-sm text-slate-400">Authorized enterprise documents. Upload requires admin/supervisor role and configured Supabase Storage bucket <code>documents</code>.</p>
        </div>
      </div>
      {error && <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">{error}</p>}
      <div className="mt-6 grid gap-6 xl:grid-cols-[360px_1fr]">
        <UploadDocumentForm />
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="min-w-full text-sm">
            <thead className="bg-white/5 text-left text-slate-300"><tr><th className="p-3">Name</th><th className="p-3">Type</th><th className="p-3">Lang</th><th className="p-3">Dept</th><th className="p-3">Status</th></tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-t border-white/10 align-top">
                  <td className="p-3">{d.name}{d.error_message ? <div className="mt-1 text-xs text-amber-300">{d.error_message}</div> : null}</td>
                  <td className="p-3">{d.document_type}</td>
                  <td className="p-3">{d.language}</td>
                  <td className="p-3">{d.department || "—"}</td>
                  <td className="p-3">{d.status}</td>
                </tr>
              ))}
              {!docs.length && <tr><td className="p-3 text-slate-400" colSpan={5}>No documents visible. Configure Supabase, run migrations/seed, and sign in.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
