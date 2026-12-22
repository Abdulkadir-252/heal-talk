import { notFound } from "next/navigation";
import { Avatar, DemoBadge } from "@/components/PsychCard.tsx";
import { demoMismatch } from "@/lib/access.ts";
import { BookingPanel } from "@/components/BookingPanel.tsx";
import { MessageButton } from "@/components/MessageButton.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { photoUrl } from "@/lib/photo.ts";
import { minutesToLabel, WEEKDAYS } from "@/lib/time.ts";

export const dynamic = "force-dynamic";

export default async function PsychologistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [me, p] = await Promise.all([
    getSessionUser(),
    prisma.psychologistProfile.findUnique({
      where: { userId: id },
      include: { user: { select: { name: true, isDemo: true, status: true } }, availability: { orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] } },
    }),
  ]);
  if (!p || p.verification !== "APPROVED" || p.user.status !== "ACTIVE") notFound();
  const order = [1, 2, 3, 4, 5, 6, 0];
  const mixed = me?.role === "PATIENT" ? demoMismatch(me.isDemo, p.user.isDemo) : null;
  const hours = order.map((d) => [WEEKDAYS[d], p.availability.filter((a) => a.weekday === d)] as const).filter(([, r]) => r.length);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_26rem]">
      <article className="space-y-6">
        <header className="flex items-center gap-4">
          <Avatar name={p.user.name} size={96} src={photoUrl(p.userId, p.photoUpdatedAt)} />
          <div>
            <h1 className="text-3xl font-bold">{p.user.name}</h1>
            <p className="text-muted">{p.title}, {p.yearsExperience} years of practice</p>
            {p.user.isDemo && <div className="mt-1.5"><DemoBadge /></div>}
          </div>
        </header>
        <p className="text-lg">{p.bio}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><h2 className="mb-2 font-bold">Can help with</h2><div className="flex flex-wrap gap-1.5">{p.specialties.map((s) => <span key={s} className="chip">{s}</span>)}</div></div>
          <div><h2 className="mb-2 font-bold">Languages</h2><p>{p.languages.join(", ")}</p></div>
          <div><h2 className="mb-2 font-bold">Session</h2><p>{p.sessionPrice.toLocaleString("tr-TR")} ₺ for 50 minutes, by video</p></div>
          <div>
            <h2 className="mb-2 font-bold">Usual hours</h2>
            <ul className="text-[0.95rem]">
              {hours.map(([day, rules]) => <li key={day}><span className="inline-block w-24">{day}</span>{rules.map((r) => `${minutesToLabel(r.startMinute)}–${minutesToLabel(r.endMinute)}`).join(", ")}</li>)}
            </ul>
          </div>
        </div>
        {me?.role === "PATIENT" && !mixed && <MessageButton withUserId={p.userId} label={`Message ${p.user.name.split(" ")[0] === "Dr." ? p.user.name : p.user.name.split(" ")[0]}`} />}
      </article>
      <aside className="panel h-fit lg:sticky lg:top-4">
        <h2 className="mb-4 text-xl font-bold">Book a session</h2>
        {mixed ? <p className="ok">{mixed}</p> : <BookingPanel psychologistId={p.userId} canBook={me?.role === "PATIENT"} signedIn={!!me} />}
        {p.user.isDemo && !mixed && <p className="mt-4 text-sm text-muted">This is a fictional profile for trying Heal Talk. Only demo accounts can book it.</p>}
      </aside>
    </div>
  );
}
