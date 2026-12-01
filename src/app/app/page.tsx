import { VoiceWorkspace } from "@/components/voice/VoiceWorkspace";

export default function AppHomePage() {
  return (
    <main className="p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/80">Main Voice Workspace</p>
          <h1 className="mt-1 text-2xl font-semibold">Speak naturally. Get grounded answers. Execute verified actions.</h1>
        </div>
        <div className="text-xs text-slate-400">
          Demo scenarios: overheating diagnosis, inventory check, ticket creation, interruption.
        </div>
      </div>
      <VoiceWorkspace />
    </main>
  );
}
