import Link from "next/link";
import { redirect } from "next/navigation";
import { AppointmentActions } from "@/components/AppointmentActions.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { formatDateTime } from "@/lib/time.ts";

export const metadata = { title: "Sessions" };
export const dynamic = "force-dynamic";

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ booked?: string }> }) {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  if (me.role === "ADMIN") redirect("/admin");
  const isPsych = me.role === "PSYCHOLOGIST";
  const { booked } = await searchParams;
  const all = await prisma.appointment.findMany({
    where: isPsych ? { psychologistId: me.id } : { patientId: me.id },
    orderBy: { startsAt: "asc" },
    include: { patient: { select: { name: true } }, psychologist: { select: { id: true, name: true } } },
  });
  const cutoff = Date.now() - 60 * 60_000;
  const upcoming = all.filter((a) => a.status === "BOOKED" && a.endsAt.getTime() >= cutoff);
  const past = all.filter((a) => !upcoming.includes(a)).reverse();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{isPsych ? "Schedule" : "Your sessions"}</h1>
      {booked && <p className="ok" role="status">Booked. You'll find the video link here when the session is about to start.</p>}
      <section className="panel">
        <h2 className="mb-3 text-xl font-bold">Upcoming</h2>
        {upcoming.length ? (
          <ul className="divide-y divide-line">
            {upcoming.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-bold">{formatDateTime(a.startsAt)}</p>
                  <p className="text-muted">with {isPsych ? a.patient.name : <Link className="text-pine underline" href={`/psychologists/${a.psychologist.id}`}>{a.psychologist.name}</Link>}{a.reason ? `: “${a.reason}”` : ""}</p>
                </div>
                <AppointmentActions id={a.id} startsAt={a.startsAt.toISOString()} endsAt={a.endsAt.toISOString()} isPsychologist={isPsych} />
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">Nothing coming up.{!isPsych && <> <Link className="text-pine underline" href="/psychologists">Book a session</Link></>}</p>}
      </section>
      {past.length > 0 && (
        <section className="panel">
          <h2 className="mb-3 text-xl font-bold">Past and cancelled</h2>
          <ul className="divide-y divide-line">
            {past.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span>{formatDateTime(a.startsAt)} with {isPsych ? a.patient.name : a.psychologist.name}</span>
                <span className={`chip ${a.status === "CANCELLED" ? "bg-alert-soft text-alert" : ""}`}>{a.status === "BOOKED" ? "Not marked" : a.status === "COMPLETED" ? "Completed" : "Cancelled"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
