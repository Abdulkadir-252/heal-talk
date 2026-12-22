"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

const FACES = ["😞", "🙁", "😐", "🙂", "😄"];
const LABELS = ["Very low", "Low", "Okay", "Good", "Very good"];

export function MoodCheckin() {
  const router = useRouter();
  const [mood, setMood] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [crisis, setCrisis] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function save() {
    if (!mood) return;
    setError("");
    try {
      const res = await api<{ crisis: string | null }>("/api/mood", "POST", { mood, note: note || undefined });
      setCrisis(res.crisis);
      setDone(true);
      router.refresh();
    } catch (e) { setError((e as Error).message); }
  }

  if (done) {
    return crisis ? <CrisisBox text={crisis} /> : <p className="ok">Saved. Thank you for checking in.</p>;
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Mood">
        {FACES.map((f, i) => (
          <button key={f} role="radio" aria-checked={mood === i + 1} aria-label={LABELS[i]} onClick={() => setMood(i + 1)}
            className={`h-12 w-12 rounded-full border-2 text-2xl ${mood === i + 1 ? "border-lilac bg-lilac-soft" : "border-transparent hover:border-line"}`}>{f}</button>
        ))}
      </div>
      {mood && (
        <>
          <label className="label" htmlFor="note">Anything behind it? <span className="font-normal text-muted">(optional, private)</span></label>
          <textarea id="note" className="field" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn" onClick={save}>Save check-in</button>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export function CrisisBox({ text }: { text: string }) {
  return (
    <div className="rounded-lg border-2 border-alert bg-alert-soft p-4 text-ink" role="alert">
      <p className="font-bold text-alert">You don't have to face this alone</p>
      <p className="mt-1">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className="btn bg-alert hover:bg-alert" href="tel:112">Call 112</a>
        <a className="btn-quiet" href="/help">More ways to get help</a>
      </div>
    </div>
  );
}
