export default function AnalyticsPage() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Analytics & ROI</h1>
      <p className="mt-1 text-sm text-slate-400">Runtime metrics should be sourced from usage_metrics/audit tables. This initial dashboard includes a transparent ROI calculator with configurable assumptions (no fabricated production savings).</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          ["Voice queries", "—", "Measured from usage_metrics"],
          ["Action completion rate", "—", "Executed confirmations / proposed"],
          ["Avg response latency", "—", "Client + server measured"],
          ["Estimated time saved", "Configurable", "See ROI calculator"],
        ].map(([k, v, d]) => (
          <div key={k} className="glass rounded-xl p-4"><p className="text-sm text-slate-400">{k}</p><p className="mt-2 text-2xl font-semibold">{v}</p><p className="mt-1 text-xs text-slate-500">{d}</p></div>
        ))}
      </div>
      <div className="glass mt-6 rounded-xl p-5">
        <h2 className="font-medium">ROI Calculator (transparent assumptions)</h2>
        <p className="mt-2 text-sm text-slate-300">Monthly net benefit = (Tasks × Minutes saved / 60 × Loaded hourly cost) - Monthly platform & operating costs. ROI = Net benefit / Operating costs × 100.</p>
        <p className="mt-2 text-xs text-slate-500">Wire this to real task telemetry and admin-configurable assumptions before claiming business impact.</p>
      </div>
    </main>
  );
}
