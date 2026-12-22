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

/** The landing page's opening question: a real check-in, the same one patients use every day. */
export function MoodHero() {
  const [picked, setPicked] = useState<number | null>(null);
  const mood = MOODS.find((m) => m.value === picked);
  return (
    <div className="rounded-2xl bg-pine p-6 text-white sm:p-10">
      <h1 className="max-w-2xl text-4xl font-bold sm:text-5xl">How are you feeling today?</h1>
      <div className="mt-6 flex flex-wrap gap-2" role="radiogroup" aria-label="Your mood today">
        {MOODS.map((m) => (
          <button
            key={m.value}
            role="radio"
            aria-checked={picked === m.value}
            onClick={() => setPicked(m.value)}
            className={`flex min-w-24 flex-col items-center rounded-xl border-2 px-4 py-3 transition-colors ${picked === m.value ? "border-white bg-white text-pine-dark" : "border-white/30 hover:border-white/70"}`}
          >
            <span className="text-3xl" aria-hidden="true">{m.face}</span>
            <span className="text-sm font-semibold">{m.label}</span>
          </button>
        ))}
      </div>
      <div className="mt-6 min-h-24 max-w-2xl" aria-live="polite">
        {mood ? (
          <>
            <p className="text-lg">{mood.reply}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/psychologists" className="rounded-lg bg-white px-4 py-2 font-semibold text-pine-dark hover:bg-lilac-soft">Find a psychologist</Link>
              <Link href="/login" className="rounded-lg border border-white/60 px-4 py-2 font-semibold hover:bg-white/10">Try the demo</Link>
            </div>
          </>
        ) : (
          <p className="text-lg text-white/80">Pick one. Then meet a licensed psychologist by video, from anywhere in Turkey, in English or Turkish.</p>
        )}
      </div>
    </div>
  );
}
