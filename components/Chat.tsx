"use client";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/fetcher.ts";
import { getSocket } from "@/lib/socket-client.ts";
import { CrisisBox } from "./MoodCheckin.tsx";

type Msg = { id: string; senderId: string; body: string; createdAt: string; readAt: string | null };
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function Chat({ conversationId, meId, otherName }: { conversationId: string; meId: string; otherName: string }) {
  const [messages, setMessages] = useState<Msg[] | null>(null);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const [crisis, setCrisis] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);
  const lastTypingSent = useRef(0);

  useEffect(() => {
    let typingTimer: ReturnType<typeof setTimeout>;
    const s = getSocket();
    const join = () => s.emit("conversation:join", conversationId, () => {});
    const load = () => api<{ messages: Msg[] }>(`/api/conversations/${conversationId}/messages`).then((r) => setMessages(r.messages)).catch((e) => setError(e.message));
    const onMsg = (m: Msg & { conversationId: string }) => {
      if (m.conversationId !== conversationId) return;
      setMessages((prev) => (prev && !prev.some((p) => p.id === m.id) ? [...prev, m] : prev));
      if (m.senderId !== meId) load(); // marks it read on the server
      setTyping(false);
    };
    const onTyping = (e: { conversationId: string; userId: string }) => {
      if (e.conversationId !== conversationId || e.userId === meId) return;
      setTyping(true);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => setTyping(false), 3000);
    };
    const onRead = (e: { conversationId: string; readerId: string }) => {
      if (e.conversationId === conversationId && e.readerId !== meId) {
        setMessages((prev) => prev?.map((m) => (m.senderId === meId && !m.readAt ? { ...m, readAt: new Date().toISOString() } : m)) ?? prev);
      }
    };
    const onConnect = () => { setOnline(true); join(); load(); };
    const onDisconnect = () => setOnline(false);
    join(); load();
    s.on("message:new", onMsg); s.on("conversation:typing", onTyping); s.on("conversation:read", onRead);
    s.on("connect", onConnect); s.on("disconnect", onDisconnect);
    return () => {
      clearTimeout(typingTimer);
      s.off("message:new", onMsg); s.off("conversation:typing", onTyping); s.off("conversation:read", onRead);
      s.off("connect", onConnect); s.off("disconnect", onDisconnect);
    };
  }, [conversationId, meId]);

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages?.length, typing]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setError("");
    setText("");
    try {
      const res = await api<{ message: Msg; crisis: string | null }>(`/api/conversations/${conversationId}/messages`, "POST", { body });
      setMessages((prev) => (prev && !prev.some((p) => p.id === res.message.id) ? [...prev, res.message] : prev));
      if (res.crisis) setCrisis(res.crisis);
    } catch (err) {
      setError((err as Error).message);
      setText(body);
    }
  }

  const lastMine = messages?.filter((m) => m.senderId === meId).at(-1);
  return (
    <div className="panel flex h-[70vh] flex-col p-0">
      {!online && <p className="bg-lilac-soft px-4 py-2 text-sm">Reconnecting… new messages will appear when you're back online.</p>}
      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {messages === null && <p className="text-muted">Loading…</p>}
        {messages?.length === 0 && <p className="text-muted">Say hello to {otherName}. Messages are private to the two of you.</p>}
        {messages?.map((m) => {
          const mine = m.senderId === meId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${mine ? "rounded-br-sm bg-pine text-white" : "rounded-bl-sm bg-mist"}`}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-0.5 text-xs ${mine ? "text-white/70" : "text-muted"}`}>
                  {timeFmt.format(new Date(m.createdAt))}{mine && m.id === lastMine?.id && m.readAt ? ", seen" : ""}
                </p>
              </div>
            </div>
          );
        })}
        {typing && <p className="text-sm text-muted">{otherName} is typing…</p>}
        <div ref={endRef} />
      </div>
      {crisis && <div className="px-4 pb-2"><CrisisBox text={crisis} /></div>}
      <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
        <label htmlFor="msg" className="sr-only">Message</label>
        <textarea id="msg" className="field resize-none" rows={1} maxLength={2000} value={text} placeholder="Write a message"
          onChange={(e) => {
            setText(e.target.value);
            if (Date.now() - lastTypingSent.current > 1500) { getSocket().emit("conversation:typing", conversationId); lastTypingSent.current = Date.now(); }
          }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); (e.currentTarget.form as HTMLFormElement).requestSubmit(); } }} />
        <button className="btn" disabled={!text.trim()}>Send</button>
      </form>
      {error && <p className="error m-3 mt-0" role="alert">{error}</p>}
    </div>
  );
}
