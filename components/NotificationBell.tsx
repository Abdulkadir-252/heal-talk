"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "@/lib/fetcher.ts";
import { getSocket } from "@/lib/socket-client.ts";

type Item = { id: string; title: string; body: string; link: string | null; readAt: string | null; createdAt: string };
type Toast = { id: string; title: string; link: string | null };

/** Bell with an unread count, a dropdown of recent notifications, and a pop-up when a new one arrives live. */
export function NotificationBell() {
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<{ items: Item[]; unread: number }>("/api/notifications");
      setItems(data.items);
      setUnread(data.unread);
    } catch { /* signed out or offline: leave the bell as it is */ }
  }, []);

  useEffect(() => {
    void load();
    const s = getSocket();
    const onNew = (n: { id: string; title: string; link?: string }) => {
      setToast({ id: n.id, title: n.title, link: n.link ?? null });
      void load();
    };
    s.on("notifications:new", onNew);
    return () => { s.off("notifications:new", onNew); };
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && unread > 0) {
      setUnread(0);
      try { await api("/api/notifications", "POST", {}); } catch { /* the count comes back on the next load */ }
    }
  }

  return (
    <div className="relative" ref={boxRef}>
      <button type="button" onClick={toggle} className="relative rounded-full p-1.5 text-ink hover:bg-line" aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-[1.15rem] rounded-full bg-alert px-1 text-center text-xs font-bold leading-[1.15rem] text-white">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[min(24rem,90vw)] rounded-xl border border-line bg-white shadow-lg">
          <p className="border-b border-line px-4 py-2 font-bold">Notifications</p>
          {items.length ? (
            <ul className="max-h-96 divide-y divide-line overflow-y-auto">
              {items.map((n) => (
                <li key={n.id} className={`px-4 py-3 ${n.readAt ? "" : "bg-lilac-soft/60"}`}>
                  <Link href={n.link ?? "/appointments"} onClick={() => setOpen(false)} className="block hover:underline">
                    <p className="font-bold">{n.title}</p>
                  </Link>
                  <p className="text-sm text-muted">{n.body}</p>
                  <p className="mt-1 text-xs text-muted">{new Date(n.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
                </li>
              ))}
            </ul>
          ) : <p className="px-4 py-6 text-muted">Nothing yet. New bookings and cancellations show up here.</p>}
        </div>
      )}
      {/* Rendered into <body>: the header's blur effect would otherwise trap a fixed-position box inside it. */}
      {toast && createPortal(
        <div role="status" className="fixed bottom-24 right-4 z-50 w-[min(22rem,90vw)] rounded-xl border border-line bg-white p-4 shadow-lg">
          <p className="font-bold">{toast.title}</p>
          <div className="mt-2 flex gap-3 text-sm">
            <Link href={toast.link ?? "/appointments"} className="text-pine underline" onClick={() => setToast(null)}>Open</Link>
            <button type="button" className="text-muted underline" onClick={() => setToast(null)}>Dismiss</button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
