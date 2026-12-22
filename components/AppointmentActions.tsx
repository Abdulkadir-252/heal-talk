"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/fetcher.ts";

const EARLY = 15 * 60_000, LATE = 10 * 60_000;

export function AppointmentActions({ id, startsAt, endsAt, isPsychologist }: { id: string; startsAt: string; endsAt: string; isPsychologist: boolean }) {
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const start = new Date(startsAt).getTime(), end = new Date(endsAt).getTime();
  const joinable = now >= start - EARLY && now <= end + LATE;

  async function act(action: "cancel" | "complete") {
    if (action === "cancel" && !confirm("Cancel this session? The other person is told straight away.")) return;
    setBusy(true);
    setError("");
    try { await api(`/api/appointments/${id}`, "PATCH", { action }); router.refresh(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {joinable ? <Link className="btn" href={`/session/${id}`}>Join video session</Link>
        : now < start ? <span className="text-sm text-muted">The room opens 15 minutes before</span> : null}
      {now < start && <button className="btn-quiet" disabled={busy} onClick={() => act("cancel")}>Cancel</button>}
      {isPsychologist && now >= start && <button className="btn-quiet" disabled={busy} onClick={() => act("complete")}>Mark as completed</button>}
      {error && <p className="error w-full" role="alert">{error}</p>}
    </div>
  );
}
