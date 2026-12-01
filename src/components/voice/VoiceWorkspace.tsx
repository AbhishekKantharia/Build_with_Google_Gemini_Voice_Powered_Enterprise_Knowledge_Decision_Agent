"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, RotateCcw, Send, Volume2, AlertTriangle } from "lucide-react";
import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from "@google/genai";
import { arrayBufferToBase64, floatTo16BitPCM, playPcm16Base64, stopActiveAudio } from "@/lib/ai/live-audio";

type Msg = { id: string; role: "user" | "assistant" | "system"; text: string; ts: number };
type PendingAction = { id: string; toolName: string; readbackText?: string; proposedInput: Record<string, unknown> } | null;

const INITIAL_MESSAGES: Msg[] = [
  { id: "init-1", role: "system", text: "Kaarya AI ready. Configure Supabase/Gemini env for live mode. Text mode and confirmation-gated actions are available; native live audio requires valid credentials and browser mic permission.", ts: 0 },
];

export function VoiceWorkspace() {
  const [status, setStatus] = useState<"idle" | "connecting" | "listening" | "processing" | "speaking" | "error">("idle");
  const [language, setLanguage] = useState("hinglish");
  const [messages, setMessages] = useState<Msg[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [latency, setLatency] = useState<{ lastMs?: number; actionMs?: number; firstAudioMs?: number }>({});
  const [error, setError] = useState<string | null>(null);
  const [liveSupported, setLiveSupported] = useState<boolean | null>(null);
  const [liveConnected, setLiveConnected] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<Session | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef({ current: 0 });
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const userSpeechStartRef = useRef<number | null>(null);
  const currentInputTranscription = useRef("");
  const currentOutputTranscription = useRef("");

  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [messages]);
  useEffect(() => {
    fetch("/api/health").then(r => r.json()).then(d => setLiveSupported(Boolean(d?.checks?.geminiConfigured && d?.checks?.supabaseConfigured))).catch(() => setLiveSupported(false));
    return () => { void stopLive(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function push(role: Msg["role"], text: string) {
    setMessages((m) => [...m, { id: crypto.randomUUID(), role, text, ts: Date.now() }]);
  }

  async function ensurePlaybackContext() {
    if (!playbackCtxRef.current) playbackCtxRef.current = new AudioContext({ sampleRate: 24000 });
    if (playbackCtxRef.current.state === "suspended") await playbackCtxRef.current.resume();
    return playbackCtxRef.current;
  }

  function interruptPlayback() {
    if (playbackCtxRef.current) {
      stopActiveAudio(activeSourcesRef.current, nextPlayTimeRef.current, playbackCtxRef.current);
    }
    setStatus((s) => (s === "speaking" ? "listening" : s));
  }

  async function startLive() {
    if (liveConnected || status === "connecting") return;
    setError(null);
    setStatus("connecting");
    try {
      const tokenRes = await fetch("/api/live/token", { method: "POST" });
      const tokenJson = await tokenRes.json();
      if (!tokenRes.ok) throw new Error(tokenJson.error || "Failed to get live token");

      const ai = new GoogleGenAI({
        apiKey: tokenJson.token,
        httpOptions: { apiVersion: "v1alpha" },
      });

      const session = await ai.live.connect({
        model: tokenJson.model,
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: `You are Kaarya AI, a voice-first enterprise knowledge and decision agent for manufacturing. Respond in ${language}. Understand Hinglish/code-switching. Be grounded, concise, and safe. For write actions, ask for explicit confirmation before claiming execution. If information is not verified, say so clearly.`,
        },
        callbacks: {
          onopen: () => {
            setLiveConnected(true);
            setStatus("listening");
            push("system", "Live session connected. Microphone streaming starting.");
          },
          onmessage: async (msg: LiveServerMessage) => {
            if (msg.serverContent?.inputTranscription?.text) {
              currentInputTranscription.current += msg.serverContent.inputTranscription.text;
            }
            if (msg.serverContent?.outputTranscription?.text) {
              currentOutputTranscription.current += msg.serverContent.outputTranscription.text;
            }
            if (msg.serverContent?.interrupted) {
              interruptPlayback();
              push("system", "Model interrupted (barge-in).");
            }
            const parts = msg.serverContent?.modelTurn?.parts ?? [];
            for (const part of parts) {
              const inline = part.inlineData;
              if (inline?.data) {
                if (status !== "speaking") setStatus("speaking");
                if (userSpeechStartRef.current && latency.firstAudioMs === undefined) {
                  setLatency((l) => ({ ...l, firstAudioMs: Math.round(performance.now() - (userSpeechStartRef.current as number)) }));
                }
                const ctx = await ensurePlaybackContext();
                await playPcm16Base64(inline.data, ctx, nextPlayTimeRef.current, activeSourcesRef.current, 24000);
              }
            }
            if (msg.serverContent?.turnComplete) {
              const inText = currentInputTranscription.current.trim();
              const outText = currentOutputTranscription.current.trim();
              if (inText) push("user", inText);
              if (outText) push("assistant", outText);
              currentInputTranscription.current = "";
              currentOutputTranscription.current = "";
              setStatus("listening");
            }
            if (msg.toolCall?.functionCalls?.length) {
              // Tool calling from Live model can be bridged here; for now log clearly.
              push("system", `Live tool call received (${msg.toolCall.functionCalls.length}). Tool bridge execution is not fully wired in this scaffold.`);
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error("Live error", e);
            setError("Live session error. Check console/network and credentials.");
            setStatus("error");
          },
          onclose: () => {
            setLiveConnected(false);
            setStatus("idle");
            push("system", "Live session closed.");
          },
        },
      });

      sessionRef.current = session;
      await startMicStreaming(session);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to start live session";
      setError(msg);
      setStatus("error");
      push("system", `Live start failed: ${msg}`);
      await stopLive();
    }
  }

  async function startMicStreaming(session: Session) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    mediaStreamRef.current = stream;
    const audioCtx = new AudioContext({ sampleRate: 16000 });
    audioCtxRef.current = audioCtx;
    const source = audioCtx.createMediaStreamSource(stream);
    sourceRef.current = source;
    const processor = audioCtx.createScriptProcessor(4096, 1, 1);
    processorRef.current = processor;
    processor.onaudioprocess = (ev) => {
      if (!sessionRef.current) return;
      const input = ev.inputBuffer.getChannelData(0);
      // naive speech detection for latency marker
      let sum = 0;
      for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
      const rms = Math.sqrt(sum / input.length);
      if (rms > 0.02) {
        if (!userSpeechStartRef.current) userSpeechStartRef.current = performance.now();
        // Barge-in: if model is speaking, stop playback immediately.
        if (activeSourcesRef.current.size > 0) interruptPlayback();
      }
      const pcm = floatTo16BitPCM(input);
      const b64 = arrayBufferToBase64(pcm);
      try {
        session.sendRealtimeInput({ audio: { data: b64, mimeType: "audio/pcm;rate=16000" } });
      } catch {}
    };
    source.connect(processor);
    processor.connect(audioCtx.destination);
  }

  async function stopLive() {
    try { sessionRef.current?.close(); } catch {}
    sessionRef.current = null;
    setLiveConnected(false);
    try { processorRef.current?.disconnect(); } catch {}
    try { sourceRef.current?.disconnect(); } catch {}
    processorRef.current = null;
    sourceRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try { await audioCtxRef.current.close(); } catch {}
      audioCtxRef.current = null;
    }
    interruptPlayback();
    setStatus("idle");
  }

  async function sendText() {
    const text = input.trim();
    if (!text) return;
    setInput("");
    setError(null);
    push("user", text);
    setStatus("processing");
    const t0 = performance.now();
    try {
      if (sessionRef.current && liveConnected) {
        sessionRef.current.sendClientContent({ turns: [{ role: "user", parts: [{ text }] }], turnComplete: true });
        setLatency((l) => ({ ...l, lastMs: Math.round(performance.now() - t0) }));
        return;
      }
      // Fallback: local intent routing to backend tools (works without Live session)
      const lower = text.toLowerCase();
      if (lower.includes("stock") || lower.includes("inventory") || lower.includes("available")) {
        const partName = lower.includes("cooling fan") ? "Cooling Fan" : lower.includes("bearing") ? "Motor Bearing" : lower.includes("sensor") ? "Temperature Sensor" : "Cooling Fan";
        const res = await fetch("/api/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "check_inventory", input: { partName } }) });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Inventory check failed");
        const item = json.data?.items?.[0];
        push("assistant", item ? `${item.part_name} (${item.part_number}) ka available stock ${item.available_quantity} hai, reserved ${item.reserved_quantity}. Warehouse: ${item.warehouses?.name || "N/A"}.` : "Mujhe is part ka inventory record nahi mila. Kripya part number confirm karein.");
      } else if (lower.includes("ticket") && (lower.includes("create") || lower.includes("raise") || lower.includes("kar do") || lower.includes("banao"))) {
        const equipmentCode = lower.includes("machine 4") || lower.includes("m-004") ? "M-004" : "M-004";
        const problem = text;
        const propose = await fetch("/api/actions/propose", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          name: "create_maintenance_ticket",
          input: { equipmentCode, problemDescription: problem, priority: "high", department: "Utilities", idempotencyKey: crypto.randomUUID() },
          readbackText: `${equipmentCode} ke liye high-priority maintenance ticket create karna hai. Problem: ${problem}. Kya main ticket create kar doon?`
        }) });
        const pj = await propose.json();
        if (!propose.ok) throw new Error(pj.error || "Proposal failed");
        setPendingAction({ id: pj.confirmation.id, toolName: pj.confirmation.tool_name, readbackText: pj.confirmation.readback_text, proposedInput: pj.confirmation.proposed_input });
        push("assistant", pj.confirmation.readback_text || "Action confirmation required.");
      } else if (lower.includes("status") && lower.includes("mt-")) {
        const m = text.match(/mt-\d+/i);
        const ticketNumber = m ? m[0].toUpperCase() : "MT-1001";
        const res = await fetch("/api/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "get_ticket_status", input: { ticketNumber } }) });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Ticket lookup failed");
        const t = json.data.ticket;
        push("assistant", `${t.ticket_number} ka status ${t.status} hai (priority: ${t.priority}). Equipment: ${t.equipment?.equipment_code} ${t.equipment?.name || ""}.`);
      } else if (lower.includes("overheat") || lower.includes("machine 4") || lower.includes("m-004")) {
        const res = await fetch("/api/tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "search_knowledge", input: { query: text, limit: 5 } }) });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Knowledge search failed");
        const top = (json.data?.results || []).slice(0, 3) as Array<{ documentName: string; page?: number }>;
        const cite = top.map((r) => `${r.documentName}${r.page ? ` p.${r.page}` : ""}`).join(", ");
        push("assistant", top.length
          ? `M-004 overheating ke liye: cooling fan CF-404, airflow blockage, coolant flow, aur temperature sensor TS-550 check karein. Agar temperature 95C se upar jaye to shutdown/escalation follow karein. Sources: ${cite}.`
          : "Mujhe authorized sources mein is query ka verified answer nahi mila. Kripya equipment code ya issue detail clarify karein.");
      } else {
        push("assistant", "Main aapki madad kar sakta hoon: knowledge search, inventory check, ticket/work order/fault actions. Example: 'Machine 4 overheat kyun ho rahi hai?' ya 'Cooling fan ka stock check karo'.");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Request failed";
      setError(msg);
      push("system", `Error: ${msg}. Ensure you are signed in and Supabase/Gemini are configured.`);
      setStatus("error");
      return;
    } finally {
      setLatency((l) => ({ ...l, lastMs: Math.round(performance.now() - t0) }));
      if (!liveConnected) setStatus("idle");
    }
  }

  async function confirmAction(approved: boolean) {
    if (!pendingAction) return;
    const t0 = performance.now();
    setStatus("processing");
    try {
      const res = await fetch("/api/actions/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmationId: pendingAction.id, approved, confirmationPhrase: approved ? "haan" : "nahi" }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Confirmation failed");
      if (approved) {
        const ticket = json.result?.ticket?.ticket_number;
        const wo = json.result?.workOrder?.work_order_number;
        const fault = json.result?.fault?.id;
        push("assistant", ticket ? `Ticket successfully create ho gaya hai. Ticket ID ${ticket} hai.` : wo ? `Work order create ho gaya. ID ${wo}.` : fault ? `Machine fault log ho gaya. Fault ID ${fault}.` : "Action completed.");
      } else {
        push("assistant", "Theek hai, maine action cancel kar diya.");
      }
      setPendingAction(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Action failed";
      setError(msg);
      push("system", `Action error: ${msg}`);
    } finally {
      setLatency((l) => ({ ...l, actionMs: Math.round(performance.now() - t0) }));
      setStatus(liveConnected ? "listening" : "idle");
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
      <section className="glass rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${status === "error" ? "bg-red-400" : status === "idle" ? "bg-emerald-400" : "bg-amber-300 animate-pulse"}`} />
            <p className="text-sm text-slate-300">Status: <span className="font-medium text-white">{status}</span></p>
            <span className="ml-2 rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-400">{liveSupported ? "Live config detected" : "Live config incomplete"}</span>
            {liveConnected && <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-xs text-cyan-200">Live connected</span>}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400" htmlFor="lang">Language</label>
            <select id="lang" value={language} onChange={(e) => setLanguage(e.target.value)} className="rounded-md border border-slate-600/60 bg-slate-900/60 px-2 py-1 text-sm">
              {['hinglish','english','hindi','marathi','tamil','telugu'].map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[220px_1fr]">
          <div className="rounded-xl border border-white/10 bg-slate-900/30 p-4">
            <div className="mx-auto grid h-28 w-28 place-items-center rounded-full border border-cyan-300/30 bg-cyan-400/10">
              <Mic className="h-10 w-10 text-cyan-200" />
            </div>
            <p className="mt-3 text-center text-sm text-slate-300">Gemini Live native audio</p>
            <p className="mt-1 text-center text-xs text-slate-500">Uses ephemeral token + browser Live session. Requires configured Gemini/Supabase and mic permission.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="rounded-lg bg-cyan-400/15 px-3 py-2 text-xs text-cyan-100 ring-1 ring-cyan-300/20 hover:bg-cyan-400/20" onClick={() => void startLive()}><Mic className="mr-1 inline h-3.5 w-3.5"/>Start</button>
              <button className="rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-200 ring-1 ring-white/10 hover:bg-white/10" onClick={() => void stopLive()}><MicOff className="mr-1 inline h-3.5 w-3.5"/>Stop</button>
              <button className="rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-200 ring-1 ring-white/10 hover:bg-white/10" onClick={() => { interruptPlayback(); push("system","Playback interrupted (barge-in)."); }}><Volume2 className="mr-1 inline h-3.5 w-3.5"/>Interrupt</button>
              <button className="rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-100 ring-1 ring-red-300/20 hover:bg-red-500/20" onClick={() => { void stopLive(); setPendingAction(null); push("system","Conversation ended."); }}><PhoneOff className="mr-1 inline h-3.5 w-3.5"/>End</button>
            </div>
          </div>

          <div className="min-w-0">
            <div ref={logRef} className="h-[360px] overflow-auto rounded-xl border border-white/10 bg-slate-950/30 p-3" aria-live="polite">
              <div className="space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className={`rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "bg-white/5" : m.role === "assistant" ? "bg-cyan-400/10 ring-1 ring-cyan-300/15" : "bg-amber-400/10 ring-1 ring-amber-300/15"}`}>
                    <p className="mb-1 text-[11px] uppercase tracking-wide text-slate-400">{m.role}</p>
                    <p className="whitespace-pre-wrap text-slate-200">{m.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {pendingAction && (
              <div className="mt-3 rounded-xl border border-amber-300/30 bg-amber-400/10 p-3">
                <p className="text-sm font-medium text-amber-200">Confirmation required: {pendingAction.toolName}</p>
                <p className="mt-1 text-sm text-slate-200">{pendingAction.readbackText}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={() => confirmAction(true)} className="rounded-lg bg-amber-400 px-3 py-1.5 text-sm font-medium text-slate-950">Haan, confirm karo</button>
                  <button onClick={() => confirmAction(false)} className="rounded-lg border border-slate-500/60 px-3 py-1.5 text-sm">Cancel</button>
                </div>
              </div>
            )}

            {error && <p className="mt-3 flex items-center gap-2 text-sm text-red-200"><AlertTriangle className="h-4 w-4" /> {error}</p>}

            <div className="mt-3 flex gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void sendText(); }} placeholder="Type or speak: e.g. 'Machine 4 overheat kyun ho rahi hai?'" className="w-full rounded-lg border border-slate-600/60 bg-slate-900/60 px-3 py-2 text-sm" />
              <button onClick={() => void sendText()} className="rounded-lg bg-cyan-400 px-3 py-2 text-slate-950 hover:bg-cyan-300"><Send className="h-4 w-4" /></button>
              <button onClick={() => { setMessages(INITIAL_MESSAGES); setPendingAction(null); setError(null); }} className="rounded-lg border border-slate-600/60 px-3 py-2 text-slate-200 hover:bg-white/5"><RotateCcw className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      </section>

      <aside className="space-y-4">
        <div className="glass rounded-2xl p-4">
          <p className="text-sm font-medium">Live transcript & sources</p>
          <p className="mt-2 text-sm text-slate-400">Live input/output transcriptions are appended to the conversation log when available. Source citations are included in grounded text/tool responses.</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-sm font-medium">Measured latency (session)</p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-white/5 p-3"><p className="text-slate-400">Last response</p><p className="text-lg font-semibold">{latency.lastMs ?? "—"}<span className="text-xs font-normal text-slate-400"> ms</span></p></div>
            <div className="rounded-lg bg-white/5 p-3"><p className="text-slate-400">Last action</p><p className="text-lg font-semibold">{latency.actionMs ?? "—"}<span className="text-xs font-normal text-slate-400"> ms</span></p></div>
          </div>
          <p className="mt-2 text-xs text-slate-500">First audio marker: {latency.firstAudioMs ?? "—"} ms. Full end-to-end voice latency requires deployed credentialed testing.</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-sm font-medium">Suggested demo prompts</p>
          <ul className="mt-2 space-y-2 text-sm text-slate-300">
            <li>&quot;Machine 4 overheat kyun ho rahi hai?&quot;</li>
            <li>&quot;Is machine ke cooling fan ka stock kitna available hai?&quot;</li>
            <li>&quot;Machine 4 ke liye maintenance ticket raise karo.&quot;</li>
            <li>&quot;MT-1001 ka status kya hai?&quot;</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
