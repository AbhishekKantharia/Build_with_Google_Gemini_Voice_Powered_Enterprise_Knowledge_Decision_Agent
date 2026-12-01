import Link from "next/link";
import { Mic, BookOpen, Boxes, Wrench, ClipboardList, Shield, BarChart3 } from "lucide-react";

const nav = [
  { href: "/app", label: "Voice Workspace", icon: Mic },
  { href: "/app/knowledge", label: "Knowledge", icon: BookOpen },
  { href: "/app/inventory", label: "Inventory", icon: Boxes },
  { href: "/app/maintenance", label: "Maintenance", icon: Wrench },
  { href: "/app/work-orders", label: "Work Orders", icon: ClipboardList },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/app/admin", label: "Admin", icon: Shield },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-white/10 bg-slate-950/40 p-4 lg:min-h-screen lg:border-b-0 lg:border-r">
        <Link href="/" className="block px-2 py-2">
          <p className="text-lg font-semibold">Kaarya AI</p>
          <p className="text-xs text-slate-400">Enterprise Voice Agent</p>
        </Link>
        <nav className="mt-4 space-y-1">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href as never} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </nav>
        <div className="mt-6 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-xs text-amber-100">
          Use only configured enterprise data sources. Verify credentials and access controls before production use.
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
