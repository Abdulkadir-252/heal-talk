import Link from "next/link";
import { MoodHero } from "@/components/MoodHero.tsx";
import { PsychCard } from "@/components/PsychCard.tsx";
import { listPsychologists } from "@/lib/queries.ts";

export const dynamic = "force-dynamic";

const STEPS = [
  ["Find someone who fits", "Filter by what you want help with and the language you're most comfortable in."],
  ["Book a 50-minute session", "Pick a free time from their calendar. Times are shown in Turkey time."],
  ["Talk by video, message between", "Join a private video room from your browser. No app to install."],
];

export default async function Home() {
  const psychs = (await listPsychologists()).slice(0, 3);
  return (
    <div className="space-y-14">
      <MoodHero />

      <section aria-labelledby="how">
        <h2 id="how" className="mb-5 text-2xl font-bold">How it works</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mist font-bold text-pine">{i + 1}</span>
              <div><h3 className="font-bold">{title}</h3><p className="text-muted">{text}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="meet">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 id="meet" className="text-2xl font-bold">Meet some of our psychologists</h2>
          <Link href="/psychologists" className="text-pine underline">See everyone</Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">{psychs.map((p) => <PsychCard key={p.userId} p={p} />)}</div>
      </section>

      <section className="grid gap-6 rounded-2xl bg-lilac-soft p-6 sm:p-8 md:grid-cols-2">
        <div>
          <h2 className="mb-2 text-2xl font-bold">Between sessions, you're not on your own</h2>
          <p>Log your mood each day and see the pattern. Talk things through with the wellbeing assistant, which also helps you prepare what to say in your next session.</p>
        </div>
        <div>
          <h2 className="mb-2 text-2xl font-bold">Private by design</h2>
          <p>Only you and your psychologist can read your messages. Video goes directly between your two browsers. You can download or delete everything we hold about you at any time.</p>
        </div>
      </section>
    </div>
  );
}
