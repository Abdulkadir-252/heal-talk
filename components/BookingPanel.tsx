"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/fetcher.ts";

const dayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });

export function BookingPanel({ psychologistId, canBook, signedIn }: { psychologistId: string; canBook: boolean; signedIn: boolean }) {
  const router = useRouter();
  const [slots, setSlots] = useState<string[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const res = await api<{ slots: string[] }>(`/api/psychologists/${psychologistId}/slots`);
      setSlots(res.slots);
    } catch (e) {
      setError((e as Error).message);
      setSlots([]);
    }
  }
  useEffect(() => { load(); }, [psychologistId]); // eslint-disable-line react-hooks/exhaustive-deps

  const byDay = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const s of slots ?? []) {
      const key = dayFmt.format(new Date(s));
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return map;
  }, [slots]);
  const days = [...byDay.keys()];
  const activeDay = day ?? days[0] ?? null;

  async function book() {
    if (!slot) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/appointments", "POST", { psychologistId, startsAt: slot, reason: reason || undefined });
      router.push("/appointments?booked=1");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setSlot(null);
      setBusy(false);
      load();
    }
  }

  if (slots === null) return <p className="text-muted">Loading free times…</p>;
  if (!days.length) return <p className="text-muted">No free times in the next two weeks. Try another psychologist, or send a message.</p>;

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Days">
        {days.map((d) => (
          <button key={d} role="tab" aria-selected={d === activeDay} onClick={() => { setDay(d); setSlot(null); }}
            className={`shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold ${d === activeDay ? "border-pine bg-pine text-white" : "border-line bg-white hover:bg-mist"}`}>
            {d}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Start times">
        {(byDay.get(activeDay!) ?? []).map((s) => (
          <button key={s} role="radio" aria-checked={slot === s} onClick={() => setSlot(s)}
            className={`rounded-lg border px-3 py-1.5 font-semibold ${slot === s ? "border-lilac bg-lilac-soft text-ink" : "border-line bg-white hover:bg-mist"}`}>
            {timeFmt.format(new Date(s))}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">Times are in Turkey time (GMT+3). Sessions last 50 minutes.</p>
      {slot && (
        <div className="space-y-3 rounded-lg bg-mist p-4">
          <p><b>{dayFmt.format(new Date(slot))}, {timeFmt.format(new Date(slot))}</b></p>
          {canBook ? (
            <>
              <div>
                <label className="label" htmlFor="reason">What would you like to talk about? <span className="font-normal text-muted">(optional, only your psychologist sees it)</span></label>
                <textarea className="field" id="reason" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
              <button className="btn" disabled={busy} onClick={book}>{busy ? "Booking…" : "Book this session"}</button>
            </>
          ) : signedIn ? (
            <p>Only patient accounts can book sessions.</p>
          ) : (
            <p><Link className="text-pine underline" href="/login">Sign in</Link> or <Link className="text-pine underline" href="/register">create an account</Link> to book.</p>
          )}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
