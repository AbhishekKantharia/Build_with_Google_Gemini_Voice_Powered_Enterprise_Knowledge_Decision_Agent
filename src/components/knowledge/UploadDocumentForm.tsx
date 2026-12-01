"use client";

import { useState } from "react";

export function UploadDocumentForm() {
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/documents/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || json.error || "Upload failed");
      setStatus(`Uploaded. Chunks indexed: ${json.chunks}. ${json.warnings?.length ? `Warnings: ${json.warnings.join("; ")}` : ""}`);
      form.reset();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="glass rounded-xl p-4 space-y-3">
      <p className="font-medium">Upload document</p>
      <input name="file" type="file" required className="block w-full text-sm text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-cyan-400/20 file:px-3 file:py-1.5 file:text-cyan-100" />
      <div className="grid grid-cols-2 gap-2">
        <input name="documentType" placeholder="Type (sop/manual)" className="rounded border border-slate-600/60 bg-slate-900/60 px-2 py-1.5 text-sm" />
        <input name="department" placeholder="Department" className="rounded border border-slate-600/60 bg-slate-900/60 px-2 py-1.5 text-sm" />
        <input name="language" placeholder="Language (en)" defaultValue="en" className="rounded border border-slate-600/60 bg-slate-900/60 px-2 py-1.5 text-sm" />
        <input name="equipmentId" placeholder="Equipment UUID (optional)" className="rounded border border-slate-600/60 bg-slate-900/60 px-2 py-1.5 text-sm" />
      </div>
      <button disabled={loading} className="rounded-lg bg-cyan-400 px-3 py-2 text-sm font-medium text-slate-950 disabled:opacity-60">{loading ? "Uploading..." : "Upload & Index"}</button>
      {status && <p className="text-xs text-slate-300">{status}</p>}
      <p className="text-[11px] text-slate-500">Supported extraction: txt/md/csv. PDF/DOCX require parser deps/runtime; files are recorded with warnings in this scaffold.</p>
    </form>
  );
}
