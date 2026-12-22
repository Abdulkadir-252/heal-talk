import Image from "next/image";
import Link from "next/link";
import { MoodHero } from "@/components/MoodHero.tsx";
import { PsychCard } from "@/components/PsychCard.tsx";
import { listPsychologists, nextFreeSession } from "@/lib/queries.ts";
import { formatTime } from "@/lib/time.ts";

export const dynamic = "force-dynamic";

const PROMISES = [
  "Every licence checked by our team",
  "Video in your browser, no app",
  "Sessions in Turkish or English",
  "Free cancellation up to 5 hours before",
];

const STEPS = [
  ["Find someone who fits", "Filter by what you'd like help with and the language you're most comfortable in. Read each psychologist's approach before you choose."],
  ["Book a 50-minute session", "Pick a free time from their calendar, shown in Turkey time. They're told the moment you book."],
  ["Meet by private video", "Join from your browser 15 minutes before. Message your psychologist between sessions."],
];

const FAQ = [
  ["How much does a session cost?", "Each psychologist sets their own price for a 50-minute session, shown on their profile before you book. Creating an account is free."],
  ["Can I cancel?", "Yes. You can cancel free of charge up to 5 hours before the session starts. After that, message your psychologist."],
  ["Who can see what I write?", "Only you and your psychologist can read your messages. Video goes directly between your two browsers and is encrypted. You can download or delete everything we hold about you at any time."],
  ["Are the psychologists real professionals?", "Psychologists apply with their licence number, and our team checks it before their profile appears or they can sign in. The example profiles are clearly labelled and are only for trying the site."],
  ["Is this for emergencies?", "No. If you or someone else is in danger, call 112 now. Our help page lists free crisis lines."],
];

function Check() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 shrink-0">
      <circle cx="10" cy="10" r="10" fill="#c9dad2" />
      <path d="m6 10.2 2.6 2.6L14.2 7" fill="none" stroke="#173f37" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function Home() {
  const [psychs, next] = await Promise.all([listPsychologists(), nextFreeSession()]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  const nextDay = next && new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(next.startsAt);
  const nextLabel = next && (nextDay === today ? "Today" : new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "long" }).format(next.startsAt));

  return (
    <div className="space-y-24">
      {/* Hero */}
      <section className="grid items-center gap-10 pt-4 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="settle">
          <p className="mb-4 text-pine">Online therapy across Turkey, in Turkish and English</p>
          <h1 className="text-[2.6rem] font-bold leading-[1.04] sm:text-6xl">Talk to a licensed psychologist from a room where you feel safe.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Choose someone who understands what you're going through, book a 50-minute video session, and keep talking between sessions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/psychologists" className="btn px-6 py-3 text-lg">Find a psychologist</Link>
            <Link href="/register" className="btn-quiet px-6 py-3 text-lg">Create a free account</Link>
          </div>
          <ul className="mt-9 grid gap-3 sm:grid-cols-2">
            {PROMISES.map((p) => <li key={p} className="flex gap-2.5 text-[0.98rem]"><Check />{p}</li>)}
          </ul>
        </div>
        <div className="settle-late relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="arch relative aspect-[4/5] bg-sage">
            <Image src="/media/hero-home-session.webp" alt="A woman sitting on her living-room floor, talking to someone on her laptop" fill priority sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover" />
          </div>
          {next && (
            <Link
              href={`/psychologists/${next.userId}`}
              className="absolute -bottom-5 left-4 right-4 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_18px_40px_-20px_rgba(15,46,40,0.55)] sm:left-auto sm:right-[-1rem] sm:w-80"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-dawn-soft" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#8a4b23" strokeWidth="2" strokeLinecap="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
              </span>
              <span>
                <span className="block text-sm text-muted">Next free session</span>
                <span className="block font-bold">{nextLabel}, {formatTime(next.startsAt)} with {next.name}</span>
              </span>
            </Link>
          )}
        </div>
      </section>

      <MoodHero />

      {/* How it works */}
      <section aria-labelledby="how">
        <h2 id="how" className="max-w-2xl text-3xl font-bold sm:text-4xl">From first click to first session in three steps</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-t-2 border-pine pt-5">
              <span className="text-5xl font-bold text-sage" style={{ fontFamily: "var(--font-display)" }} aria-hidden="true">{i + 1}</span>
              <h3 className="mt-2 text-xl font-bold">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Video sessions */}
      <section className="grid items-center gap-10 lg:grid-cols-2" aria-labelledby="video">
        <div className="relative overflow-hidden rounded-[2rem] bg-sage">
          <Image src="/media/video-call.webp" alt="A woman smiling and waving at her laptop during a video call" width={1200} height={675} sizes="(min-width: 1024px) 50vw, 100vw" className="h-full w-full object-cover" />
        </div>
        <div>
          <h2 id="video" className="text-3xl font-bold sm:text-4xl">Your session happens wherever you are</h2>
          <p className="mt-4 text-lg text-muted">At home, in a parked car, on a lunch break. All you need is a browser with a camera.</p>
          <ul className="mt-6 space-y-4">
            <li className="flex gap-3"><Check /><span><b>Private by design.</b> The video is encrypted between your browser and your psychologist's, and it is never recorded or stored.</span></li>
            <li className="flex gap-3"><Check /><span><b>No app to install.</b> The room opens 15 minutes before your session, and you can test your camera first.</span></li>
            <li className="flex gap-3"><Check /><span><b>Messages between sessions.</b> Share how the week went or ask a question, in a thread only the two of you can read.</span></li>
          </ul>
        </div>
      </section>

      {/* Psychologists */}
      {psychs.length > 0 && (
        <section aria-labelledby="meet">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="meet" className="text-3xl font-bold sm:text-4xl">Meet our psychologists</h2>
              <p className="mt-2 text-muted">Every profile below has had its licence checked before appearing here.</p>
            </div>
            <Link href="/psychologists" className="btn-quiet">See everyone</Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{psychs.slice(0, 3).map((p) => <PsychCard key={p.userId} p={p} />)}</div>
        </section>
      )}

      {/* Between sessions, over a slow, calm video */}
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-pine-deep text-white" aria-labelledby="between">
        <video
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45 motion-reduce:hidden"
          src="/media/calm-light.mp4" autoPlay muted loop playsInline preload="metadata" aria-hidden="true"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-pine-deep via-pine-deep/85 to-pine-deep/30" aria-hidden="true" />
        <div className="max-w-2xl p-8 sm:p-14">
          <h2 id="between" className="text-3xl font-bold sm:text-4xl">Between sessions, you're not on your own</h2>
          <p className="mt-4 text-lg text-white/80">
            Log your mood each day and watch the pattern take shape. Talk things through with the wellbeing assistant, which also helps you prepare what you'd like to say next time.
          </p>
          <p className="mt-4 text-white/80">New here? The guide in the corner of every page answers questions about booking, prices and privacy, any time.</p>
          <Link href="/register" className="btn-light mt-8">Start for free</Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]" aria-labelledby="faq">
        <div>
          <h2 id="faq" className="text-3xl font-bold sm:text-4xl">Questions people ask before their first session</h2>
          <div className="arch mt-8 hidden aspect-[3/4] max-w-xs bg-sage lg:block">
            <Image src="/media/quiet-room.webp" alt="" width={900} height={1200} className="h-full w-full object-cover" />
          </div>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold [&::-webkit-details-marker]:hidden">
                {q}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mist text-pine transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 max-w-2xl text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* For psychologists */}
      <section className="grid items-center gap-10 rounded-[2rem] bg-mist p-7 sm:p-10 lg:grid-cols-2" aria-labelledby="join">
        <div>
          <h2 id="join" className="text-3xl font-bold sm:text-4xl">Are you a licensed psychologist?</h2>
          <p className="mt-4 text-lg text-muted">
            Apply with your licence number. Once our team has verified it, you can sign in, write your profile, set your weekly hours and start receiving bookings. You're notified the moment someone books.
          </p>
          <Link href="/register?as=psychologist" className="btn mt-7">Apply to join Heal Talk</Link>
        </div>
        <div className="overflow-hidden rounded-[1.5rem] bg-sage">
          <Image src="/media/psychologist-at-work.webp" alt="A therapist with headphones taking notes during an online session" width={1200} height={800} sizes="(min-width: 1024px) 45vw, 100vw" className="h-full w-full object-cover" />
        </div>
      </section>
    </div>
  );
}
