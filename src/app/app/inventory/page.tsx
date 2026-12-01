import { createClient } from "@/lib/supabase/server";


type InventoryRow = {
  part_number: string;
  part_name: string;
  available_quantity: number;
  reserved_quantity: number;
  min_stock: number;
  last_updated_at: string;
  warehouses: { name: string; location: string | null } | null;
};

export default async function InventoryPage() {
  const supabase = await createClient().catch(() => null);
  let items: InventoryRow[] = [];
  let error: string | null = null;
  if (supabase) {
    const { data, error: err } = await supabase
      .from("inventory_items")
      .select("part_number,part_name,available_quantity,reserved_quantity,min_stock,last_updated_at,warehouses(name,location)")
      .order("part_name")
      .limit(100);
    if (err) error = err.message;
    else items = (data ?? []) as unknown as InventoryRow[];
  } else {
    error = "Supabase not configured.";
  }
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Inventory Dashboard</h1>
      <p className="mt-1 text-sm text-slate-400">Real inventory data from database (seeded demo data is simulated).</p>
      {error && <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">{error}</p>}
      <div className="mt-6 overflow-x-auto rounded-xl border border-white/10">
        <table className="min-w-full text-sm">
          <thead className="bg-white/5 text-left text-slate-300"><tr><th className="p-3">Part</th><th className="p-3">Available</th><th className="p-3">Reserved</th><th className="p-3">Warehouse</th><th className="p-3">Stock</th></tr></thead>
          <tbody>
            {items.map((i) => {
              const low = i.available_quantity <= i.min_stock;
              return (
                <tr key={i.part_number} className="border-t border-white/10">
                  <td className="p-3">{i.part_name} <span className="text-slate-500">({i.part_number})</span></td>
                  <td className="p-3">{i.available_quantity}</td>
                  <td className="p-3">{i.reserved_quantity}</td>
                  <td className="p-3">{i.warehouses?.name || "—"}</td>
                  <td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs ${low ? "bg-red-500/15 text-red-200" : "bg-emerald-500/15 text-emerald-200"}`}>{low ? "Low" : "OK"}</span></td>
                </tr>
              );
            })}
            {!items.length && <tr><td className="p-3 text-slate-400" colSpan={5}>No inventory visible.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  );
}
