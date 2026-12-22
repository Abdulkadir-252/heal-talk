"use client";
import { useEffect, useState } from "react";

const PHASES = [["Breathe in", 4], ["Hold", 4], ["Breathe out", 4], ["Hold", 4]] as const;

/** Box breathing: 4 seconds in, hold, out, hold. The circle grows and shrinks with your breath. */
export function Breathing() {
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [left, setLeft] = useState(4);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setLeft((l) => {
        if (l > 1) return l - 1;
        setPhase((p) => (p + 1) % PHASES.length);
        return 4;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running]);
  const big = running && (phase === 0 || phase === 1);
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <div className="flex h-44 w-44 items-center justify-center">
        <div className="flex items-center justify-center rounded-full bg-lilac-soft text-lilac transition-all ease-in-out"
          style={{ width: big ? 176 : 96, height: big ? 176 : 96, transitionDuration: running ? "4000ms" : "300ms" }}>
          <span className="font-bold" aria-live="polite">{running ? `${PHASES[phase][0]} ${left}` : "Ready"}</span>
        </div>
      </div>
      <button className="btn-quiet" onClick={() => { setRunning(!running); setPhase(0); setLeft(4); }}>{running ? "Stop" : "Start box breathing"}</button>
    </div>
  );
}
