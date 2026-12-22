import Link from "next/link";
import { redirect } from "next/navigation";
import { AppointmentActions } from "@/components/AppointmentActions.tsx";
import { Breathing } from "@/components/Breathing.tsx";
import { DemoSessionButton } from "@/components/DemoSessionButton.tsx";
import { MoodChart } from "@/components/MoodChart.tsx";
import { MoodCheckin } from "@/components/MoodCheckin.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { upcomingFor } from "@/lib/appointmentsQuery.ts";
import { prisma } from "@/lib/db.ts";
import { DEMO_ACCOUNTS } from "@/lib/demo.ts";
import { formatDateTime, formatTime, localParts } from "@/lib/time.ts";

export const metadata = { title: "Home" };
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  if (me.role === "ADMIN") redirect("/admin");
  const isDemoPair = me.email === DEMO_ACCOUNTS.patient || me.email === DEMO_ACCOUNTS.psychologist;

  if (me.role === "PSYCHOLOGIST") {
    const [profile, upcoming, unread] = await Promise.all([
      prisma.psychologistProfile.findUniqueOrThrow({ where: { userId: me.id }, include: { _count: { select: { availability: true } } } }),
      upcomingFor(me.id, "PSYCHOLOGIST"),
      prisma.message.count({ where: { conversation: { psychologistId: me.id }, senderId: { not: me.id }, readAt: null } }),
    ]);
    const today = localParts(new Date()).dateKey;
    const todays = upcoming.filter((a) => localParts(a.startsAt).dateKey === today);
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Good to see you, {me.name.split(" ")[0] === "Dr." ? me.name : me.name.split(" ")[0]}</h1>
        {profile.verification !== "APPROVED" && (
          <div className="rounded-lg bg-lilac-soft p-4">
            <p className="font-bold">{profile.verification === "PENDING" ? "Your profile is waiting for verification" : "Your profile wasn't approved"}</p>
            <p>{profile.verification === "PENDING" ? "Patients will see you once an admin has checked your licence. Meanwhile, " : "Contact support if you think this is a mistake. You can still "}<Link className="text-pine underline" href="/settings">complete your profile and hours</Link>.</p>
          </div>
        )}
        {profile._count.availability === 0 && profile.verification === "APPROVED" && <p className="ok">Add your weekly hours in <Link className="underline" href="/settings">Profile and hours</Link> so patients can book.</p>}
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Sessions today" value={todays.length} />
          <Stat label="Upcoming sessions" value={upcoming.length} />
          <Stat label="Unread messages" value={unread} href="/messages" />
        </div>
        <section className="panel">
          <h2 className="mb-3 text-xl font-bold">Today</h2>
          {todays.length ? (
            <ul className="divide-y divide-line">
              {todays.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div><p className="font-bold">{formatTime(a.startsAt)} with {a.patient.name}</p>{a.reason && <p className="text-sm text-muted">“{a.reason}”</p>}</div>
                  <AppointmentActions id={a.id} startsAt={a.startsAt.toISOString()} endsAt={a.endsAt.toISOString()} isPsychologist />
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">No sessions today. Your full schedule is under <Link className="text-pine underline" href="/appointments">Schedule</Link>.</p>}
        </section>
        {isDemoPair && <DemoPanel />}
      </div>
    );
  }

  const [upcoming, moods, psychs] = await Promise.all([
    upcomingFor(me.id, "PATIENT", 3),
    prisma.moodEntry.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 14 }),
    prisma.appointment.count({ where: { patientId: me.id } }),
  ]);
  const next = upcoming[0];
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Hello, {me.name.split(" ")[0]}</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2 className="mb-3 text-xl font-bold">How are you today?</h2>
          <MoodCheckin />
          <div className="mt-5 border-t border-line pt-4"><MoodChart entries={[...moods].reverse()} /></div>
        </section>
        <div className="space-y-6">
          <section className="panel">
            <h2 className="mb-3 text-xl font-bold">Your next session</h2>
            {next ? (
              <div className="space-y-3">
                <p><b>{formatDateTime(next.startsAt)}</b> with <Link className="text-pine underline" href={`/psychologists/${next.psychologist.id}`}>{next.psychologist.name}</Link></p>
                <AppointmentActions id={next.id} startsAt={next.startsAt.toISOString()} endsAt={next.endsAt.toISOString()} isPsychologist={false} />
              </div>
            ) : (
              <p>{psychs ? "Nothing booked right now." : "You haven't booked a session yet."} <Link className="text-pine underline" href="/psychologists">Find a psychologist</Link></p>
            )}
          </section>
          <section className="panel">
            <h2 className="mb-1 text-xl font-bold">Need a moment?</h2>
            <p className="mb-2 text-muted">Slow breathing calms the body's stress response. Follow the circle for a minute.</p>
            <Breathing />
          </section>
        </div>
      </div>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-lilac-soft p-5">
        <div><h2 className="text-xl font-bold">Talk it through</h2><p>The wellbeing assistant listens any time and helps you prepare for your next session.</p></div>
        <Link className="btn" href="/assistant">Open the assistant</Link>
      </section>
      {isDemoPair && <DemoPanel />}
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: number; href?: string }) {
  const body = <><p className="text-4xl font-bold text-pine" style={{ fontFamily: "var(--font-display)" }}>{value}</p><p className="text-muted">{label}</p></>;
  return href ? <Link href={href} className="panel block hover:bg-mist">{body}</Link> : <div className="panel">{body}</div>;
}

function DemoPanel() {
  return (
    <section className="panel border-dashed">
      <h2 className="mb-1 text-xl font-bold">Try a video session</h2>
      <p className="mb-3 text-muted">Open the demo patient in one browser and the demo psychologist (Dr. Elif Arslan) in a private window. Press this button in both: you'll meet in the same room.</p>
      <DemoSessionButton />
    </section>
  );
}
