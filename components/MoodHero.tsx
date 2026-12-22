"use client";
import Link from "next/link";
import { useState } from "react";

const MOODS = [
  { value: 1, face: "😞", label: "Very low", reply: "That sounds heavy. You don't have to carry it alone. If you feel unsafe, call 112 now." },
  { value: 2, face: "🙁", label: "Low", reply: "Low days are worth talking about. A psychologist can help you find what's behind them." },
  { value: 3, face: "😐", label: "Okay", reply: "“Okay” is a fine place to start. Many people book a session just to understand themselves better." },
  { value: 4, face: "🙂", label: "Good", reply: "Glad to hear it. Sessions also help you keep the good days coming." },
  { value: 5, face: "😄", label: "Very good", reply: "Wonderful. Check in daily and you'll see your patterns over time." },
];

/** A one-minute check-in on the home page: the same one patients use every day. */
export function MoodHero() {
  const [picked, setPicked] = useState<number | null>(null);
  const mood = MOODS.find((m) => m.value === picked);
  return (
    <section id="check-in" aria-labelledby="check-in-title" className="grid gap-8 rounded-[2rem] bg-pine-deep p-7 text-white sm:p-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
      <div>
        <h2 id="check-in-title" className="text-3xl font-bold sm:text-4xl">How are you feeling today?</h2>
        <p className="mt-3 text-white/75">A one-minute check-in. Nothing is saved unless you have an account.</p>
      </div>
      <div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Your mood today">
          {MOODS.map((m) => (
            <button
              key={m.value}
              role="radio"
              aria-checked={picked === m.value}
              onClick={() => setPicked(m.value)}
              className={`flex min-w-[5.5rem] flex-1 flex-col items-center gap-1 rounded-2xl border px-3 py-3 transition-colors ${picked === m.value ? "border-dawn bg-dawn text-pine-deep" : "border-white/20 bg-white/5 hover:border-white/50"}`}
            >
              <span className="text-3xl" aria-hidden="true">{m.face}</span>
              <span className="text-sm font-semibold">{m.label}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 min-h-20" aria-live="polite">
          {mood ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="flex-1 basis-72 text-lg">{mood.reply}</p>
              <Link href="/psychologists" className="btn-light">Find a psychologist</Link>
            </div>
          ) : (
            <p className="text-white/70">Pick the one closest to how you feel right now.</p>
          )}
        </div>
      </div>
    </section>
  );
}
