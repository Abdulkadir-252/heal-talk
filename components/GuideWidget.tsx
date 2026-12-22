"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CRISIS_MESSAGE } from "@/lib/crisis.ts";
import { GUIDE_STARTERS, GUIDE_WELCOME } from "@/lib/guide.ts";

type Turn = { role: "user" | "assistant"; content: string };
const SEEN_KEY = "healtalk-guide-seen";
const PATH = /(\/(?:psychologists\/[A-Za-z0-9_-]+|psychologists|appointments|messages|settings|help|privacy|register|login|assistant)\b)/;

/** Plain text with the site paths the guide mentions turned into links. */
function Linked({ text }: { text: string }) {
  return (
    <>
      {text.split(PATH).map((part, i) => (i % 2
        ? <a key={i} href={part} className="font-bold underline">{part.startsWith("/psychologists/") ? "Open profile" : part}</a>
        : part))}
    </>
  );
}

/** The chat bubble on every page: welcomes visitors and answers questions about how Heal Talk works. */
export function GuideWidget() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [crisis, setCrisis] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // A one-time hello for first-time visitors, a few seconds after they arrive.
  useEffect(() => {
    if (localStorage.getItem(SEEN_KEY)) return;
    const t = setTimeout(() => setNudge(true), 4000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [turns, open]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  // Stay out of the way during a video session and on the full assistant page.
  if (path?.startsWith("/session/") || path === "/assistant") return null;

  function show() {
    setOpen(true);
    setNudge(false);
    localStorage.setItem(SEEN_KEY, "1");
  }

  async function ask(content: string) {
    if (!content.trim() || busy) return;
    const history: Turn[] = [...turns, { role: "user" as const, content: content.trim().slice(0, 1000) }].slice(-12);
    setTurns([...history, { role: "assistant", content: "" }]);
    setText("");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/guide", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: history }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "The guide is unavailable right now.");
      if (res.headers.get("x-crisis") === "1") setCrisis(true);
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setTurns([...history, { role: "assistant", content: reply.replace(CRISIS_MESSAGE, "").trimStart() }]);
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
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <section aria-label="Heal Talk guide" className="flex h-[min(34rem,75vh)] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-xl">
          <header className="flex items-center justify-between bg-pine px-4 py-3 text-white">
            <div>
              <p className="font-bold" style={{ fontFamily: "var(--font-display)" }}>Heal Talk guide</p>
              <p className="text-xs text-white/80">Questions about the site, answered here</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded p-1 hover:bg-white/15" aria-label="Close the guide">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            <p className="max-w-[90%] rounded-2xl bg-lilac-soft px-4 py-2">{GUIDE_WELCOME}</p>
            {turns.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {GUIDE_STARTERS.map((s) => <button key={s} type="button" className="chip hover:bg-line" onClick={() => ask(s)}>{s}</button>)}
              </div>
            )}
            {turns.map((t, i) => (
              <div key={i} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-4 py-2 ${t.role === "user" ? "bg-pine text-white" : "bg-lilac-soft"}`}>
                  {t.role === "assistant" ? <Linked text={t.content} /> : t.content}
                  {!t.content && busy && i === turns.length - 1 ? "…" : ""}
                </p>
              </div>
            ))}
            {crisis && (
              <div className="rounded-xl border border-alert bg-alert-soft p-3 text-sm" role="alert">
                <p className="font-bold text-alert">You deserve support right now</p>
                <p>{CRISIS_MESSAGE}</p>
                <a className="mt-2 inline-block font-bold text-alert underline" href="tel:112">Call 112</a>
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form className="flex gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
            <label htmlFor="guide-ask" className="sr-only">Your question</label>
            <input ref={inputRef} id="guide-ask" className="field" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about Heal Talk" />
            <button className="btn" disabled={busy || !text.trim()}>Send</button>
          </form>
          {error && <p className="error mx-3 mb-3" role="alert">{error}</p>}
        </section>
      )}
      {nudge && !open && (
        <button type="button" onClick={show} className="max-w-[16rem] rounded-2xl border border-line bg-white px-4 py-3 text-left shadow-lg">
          <span className="font-bold">Hi, welcome to Heal Talk.</span> <span className="text-muted">Questions about booking? Ask me.</span>
        </button>
      )}
      <button type="button" onClick={() => (open ? setOpen(false) : show())} aria-expanded={open}
        aria-label={open ? "Close the guide" : "Open the Heal Talk guide"}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-pine text-white shadow-lg hover:bg-pine-dark">
        <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
          <path d="M4 8a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5h-7l-6 6v-6H9a5 5 0 0 1-5-5z" fill="currentColor" />
          <path d="M16 17.5s-5-2.9-5-6.1A2.6 2.6 0 0 1 16 10a2.6 2.6 0 0 1 5 1.4c0 3.2-5 6.1-5 6.1z" fill="#24574c" />
        </svg>
      </button>
    </div>
  );
}
