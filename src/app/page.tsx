import Link from "next/link";
import { ArrowRight, ShieldCheck, Mic, Database, Workflow, Languages } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-400/15 ring-1 ring-amber-300/30">
            <Mic className="h-5 w-5 text-amber-300" />
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight">Kaarya AI</p>
            <p className="text-xs text-slate-400">Voice-Powered Enterprise Knowledge & Decision Agent</p>
          </div>
        </div>
        <nav className="flex items-center gap-3">
          <Link href="/auth/sign-in" className="rounded-lg px-4 py-2 text-sm text-slate-200 hover:bg-white/5">Sign in</Link>
          <Link href="/app" className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-amber-300">Open Demo Workspace</Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl gap-10 px-6 pb-16 pt-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="mb-4 inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-200">
            Hinglish-first • Gemini Live • Supabase + RLS • Verified Actions
          </p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            Your Voice. Your Language. Your Enterprise. <span className="text-amber-300">Your Actions.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300">
            Kaarya AI helps manufacturing teams search SOPs, troubleshoot machines, check inventory, and execute authorized maintenance actions through natural conversation—without switching systems.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/app" className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-medium text-slate-950 hover:bg-amber-300">
              Launch Voice Workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="#how-it-works" className="inline-flex items-center gap-2 rounded-xl border border-slate-600/60 px-5 py-3 text-slate-200 hover:bg-white/5">
              How it works
            </Link>
          </div>
          <div className="mt-8 grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
            <div className="glass rounded-xl p-4"><p className="font-medium text-white">Grounded answers</p><p className="mt-1 text-slate-400">Citations from authorized enterprise docs.</p></div>
            <div className="glass rounded-xl p-4"><p className="font-medium text-white">Confirmed actions</p><p className="mt-1 text-slate-400">Read-back + explicit confirmation before writes.</p></div>
            <div className="glass rounded-xl p-4"><p className="font-medium text-white">Measured latency</p><p className="mt-1 text-slate-400">Real runtime metrics, no fabricated claims.</p></div>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <p className="text-sm text-slate-400">Live Voice Workspace (Preview)</p>
              <p className="font-medium">Machine 4 overheating investigation</p>
            </div>
            <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs text-emerald-300 ring-1 ring-emerald-300/20">Secure by design</span>
          </div>
          <div className="mt-5 space-y-3 text-sm">
            <div className="rounded-xl bg-white/5 p-3"><p className="text-slate-400">Operator (Hinglish)</p><p>&quot;Machine 4 phir se overheat ho rahi hai. Last time iska solution kya tha?&quot;</p></div>
            <div className="rounded-xl bg-cyan-400/10 p-3 ring-1 ring-cyan-300/20"><p className="text-cyan-200">Kaarya AI</p><p>&quot;M-004 ke manual aur previous ticket ke hisaab se cooling fan CF-404 aur airflow blockage check karna chahiye...&quot;</p><p className="mt-2 text-xs text-cyan-100/80">Sources: M-004 Manual p.12, SOP Overheating p.3, MT-1001</p></div>
            <div className="rounded-xl bg-amber-400/10 p-3 ring-1 ring-amber-300/20"><p className="text-amber-200">Action proposal</p><p>&quot;Kya main M-004 ke liye high-priority maintenance ticket create kar doon?&quot;</p></div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-12">
        <h2 className="text-2xl font-semibold">Built for real industrial workflows</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Mic, title: "Native voice interaction", desc: "Gemini Live audio-to-audio with interruption handling and live transcripts." },
            { icon: Languages, title: "Multilingual understanding", desc: "Hinglish, English, Hindi and more with code-switch aware responses." },
            { icon: Database, title: "Grounded knowledge", desc: "Hybrid retrieval over SOPs, manuals, tickets, and inventory with citations." },
            { icon: Workflow, title: "Authorized actions", desc: "Secure tools for tickets, work orders, faults, and inventory checks." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass rounded-xl p-5">
              <Icon className="h-5 w-5 text-cyan-300" />
              <p className="mt-3 font-medium">{title}</p>
              <p className="mt-2 text-sm text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-20">
        <div className="glass flex flex-col gap-4 rounded-2xl p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="flex items-center gap-2 font-medium"><ShieldCheck className="h-4 w-4 text-emerald-300" /> Security-first architecture</p>
            <p className="mt-1 text-sm text-slate-400">Supabase Auth + RLS, server-side tool authorization, audit logs, and confirmation before write actions.</p>
          </div>
          <Link href="/auth/sign-in" className="rounded-lg border border-slate-600/60 px-4 py-2 text-sm hover:bg-white/5">Sign in to continue</Link>
        </div>
      </section>
    </main>
  );
}
