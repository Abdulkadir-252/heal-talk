import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { VideoRoom } from "@/components/VideoRoom.tsx";
import { canJoinSession } from "@/lib/appointments.ts";
import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { iceServers } from "@/lib/ice.ts";
import { formatDateTime } from "@/lib/time.ts";

export const metadata = { title: "Video session" };
export const dynamic = "force-dynamic";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  const { id } = await params;
  const appt = await prisma.appointment.findUnique({
    where: { id },
    include: { patient: { select: { name: true } }, psychologist: { select: { name: true } } },
  });
  if (!appt || (appt.patientId !== me.id && appt.psychologistId !== me.id)) notFound();
  const other = appt.patientId === me.id ? appt.psychologist.name : appt.patient.name;
  const allowed = canJoinSession(appt, me.id, new Date());
  if (!allowed.ok) {
    return (
      <div className="panel mx-auto max-w-lg text-center">
        <h1 className="mb-2 text-2xl font-bold">Session with {other}</h1>
        <p className="mb-1">{formatDateTime(appt.startsAt)}</p>
        <p className="mb-4 text-muted">{allowed.reason}</p>
        <Link className="btn" href="/appointments">Back to sessions</Link>
      </div>
    );
  }
  return <VideoRoom appointmentId={id} otherName={other} endsAt={appt.endsAt.toISOString()} iceServers={iceServers()} />;
}
