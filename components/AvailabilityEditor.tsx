"use client";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

type Rule = { weekday: number; startMinute: number; endMinute: number };
const DAYS = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]] as const;
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

export function AvailabilityEditor({ initial, readOnly }: { initial: Rule[]; readOnly: boolean }) {
  const [rules, setRules] = useState<Rule[]>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const update = (i: number, patch: Partial<Rule>) => setRules(rules.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function save() {
    try { await api("/api/me/availability", "PUT", { rules }); setMsg({ ok: true, text: "Hours saved. Patients can now book these times." }); }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
  }

  return (
    <div className="space-y-3">
      <p className="text-muted">Sessions start on the hour inside each opening and last 50 minutes. Times are Turkey time.</p>
      <fieldset disabled={readOnly} className="space-y-2">
        <legend className="sr-only">Weekly openings</legend>
        {DAYS.map(([day, name]) => {
          const mine = rules.map((r, i) => [r, i] as const).filter(([r]) => r.weekday === day);
          return (
            <div key={day} className="flex flex-wrap items-center gap-2 border-b border-line py-2">
              <span className="w-28 font-semibold">{name}</span>
              {mine.length === 0 && <span className="text-muted">Unavailable</span>}
              {mine.map(([r, i]) => (
                <span key={i} className="flex items-center gap-1 rounded-lg bg-mist px-2 py-1">
                  <label className="sr-only" htmlFor={`s${i}`}>{name} start</label>
                  <input id={`s${i}`} type="time" step={1800} className="rounded border border-line bg-white px-1" value={toTime(r.startMinute)} onChange={(e) => update(i, { startMinute: toMin(e.target.value) })} />
                  to
                  <label className="sr-only" htmlFor={`e${i}`}>{name} end</label>
                  <input id={`e${i}`} type="time" step={1800} className="rounded border border-line bg-white px-1" value={toTime(r.endMinute)} onChange={(e) => update(i, { endMinute: toMin(e.target.value) })} />
                  <button className="px-1 text-alert" aria-label={`Remove ${name} opening`} onClick={() => setRules(rules.filter((_, j) => j !== i))}>✕</button>
                </span>
              ))}
              <button className="text-sm text-pine underline" onClick={() => setRules([...rules, { weekday: day, startMinute: 540, endMinute: 720 }])}>Add hours</button>
            </div>
          );
        })}
        <button className="btn" onClick={save}>Save hours</button>
      </fieldset>
      {msg && <p className={msg.ok ? "ok" : "error"} role="status">{msg.text}</p>}
    </div>
  );
}
