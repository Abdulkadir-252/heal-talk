"use client";
import { useEffect, useRef, useState } from "react";
import { CrisisBox } from "./MoodCheckin.tsx";
import { CRISIS_MESSAGE } from "@/lib/crisis.ts";

type Turn = { role: "user" | "assistant"; content: string };
const STARTERS = ["I feel anxious before exams", "I can't sleep lately", "Help me prepare for my next session", "Sınavlardan önce çok stresliyim"];

export function Assistant() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [crisis, setCrisis] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [turns]);

  async function ask(content: string) {
    if (!content.trim() || busy) return;
    const history: Turn[] = [...turns, { role: "user" as const, content: content.trim() }].slice(-20);
    setTurns([...history, { role: "assistant", content: "" }]);
    setText("");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "The assistant is unavailable.");
      if (res.headers.get("x-crisis") === "1") setCrisis(true);
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        const shown = reply.replace(CRISIS_MESSAGE, "").trimStart();
        setTurns([...history, { role: "assistant", content: shown }]);
      }
    } catch (e) {
      setError((e as Error).message);
      setTurns(history.slice(0, -1));
      setText(content);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel flex h-[70vh] flex-col p-0">
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {turns.length === 0 && (
          <div>
            <p className="mb-3">Hi. What's on your mind today? You can write in English or Turkish.</p>
            <div className="flex flex-wrap gap-2">{STARTERS.map((s) => <button key={s} className="chip hover:bg-line" onClick={() => ask(s)}>{s}</button>)}</div>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
            <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 ${t.role === "user" ? "bg-pine text-white" : "bg-lilac-soft"}`}>
              {t.content || (busy && i === turns.length - 1 ? "…" : "")}
            </p>
          </div>
        ))}
        {crisis && <CrisisBox text={CRISIS_MESSAGE} />}
        <div ref={endRef} />
      </div>
      <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
        <label htmlFor="ask" className="sr-only">Your message</label>
        <input id="ask" className="field" maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write how you feel" />
        <button className="btn" disabled={busy || !text.trim()}>Send</button>
      </form>
      {error && <p className="error m-3 mt-0" role="alert">{error}</p>}
    </div>
  );
}
