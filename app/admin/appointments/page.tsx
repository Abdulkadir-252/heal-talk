import Link from "next/link";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { formatDateTime } from "@/lib/time.ts";

export const metadata = { title: "All appointments" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const STATUSES = ["ALL", "BOOKED", "CANCELLED", "COMPLETED"] as const;
const WHEN = { upcoming: "Upcoming", past: "Past", all: "Any time" } as const;
const LABEL = { BOOKED: "Booked", CANCELLED: "Cancelled", COMPLETED: "Completed" } as const;
const TONE = { BOOKED: "bg-mist text-pine", CANCELLED: "bg-alert-soft text-alert", COMPLETED: "bg-lilac-soft text-ink" } as const;

type Search = { status?: string; when?: string; q?: string; page?: string };

export default async function AdminAppointmentsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  if (me.role !== "ADMIN") redirect("/dashboard");

  const sp = await searchParams;
  const status = STATUSES.includes(sp.status as never) ? (sp.status as (typeof STATUSES)[number]) : "ALL";
  const when = (sp.when && sp.when in WHEN ? sp.when : "upcoming") as keyof typeof WHEN;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Math.min(1000, Number(sp.page) || 1));
  const now = new Date();

  const where: Prisma.AppointmentWhereInput = {
    ...(status !== "ALL" && { status }),
    ...(when === "upcoming" && { startsAt: { gte: now } }),
    ...(when === "past" && { startsAt: { lt: now } }),
    ...(q && {
      OR: [
        { patient: { name: { contains: q, mode: "insensitive" } } },
        { patient: { email: { contains: q, mode: "insensitive" } } },
        { psychologist: { name: { contains: q, mode: "insensitive" } } },
      ],
    }),
  };

  const [rows, total, byStatus] = await Promise.all([
    prisma.appointment.findMany({
      where,
      orderBy: { startsAt: when === "past" ? "desc" : "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        patient: { select: { name: true, email: true } },
        psychologist: { select: { id: true, name: true } },
      },
    }),
    prisma.appointment.count({ where }),
    prisma.appointment.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: keyof typeof LABEL) => byStatus.find((b) => b.status === s)?._count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (over: Partial<Search>) => {
    const p = new URLSearchParams({ status, when, ...(q && { q }), page: "1", ...over });
    return `/admin/appointments?${p}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">All appointments</h1>
          <p className="text-muted">Every booking on Heal Talk, in Turkey time. What patients write about their reasons stays between them and their psychologist.</p>
        </div>
        <Link href="/admin" className="btn-quiet">Back to overview</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(["BOOKED", "COMPLETED", "CANCELLED"] as const).map((s) => (
          <Link key={s} href={link({ status: s, when: "all" })} className="panel hover:border-pine">
            <p className="text-3xl font-bold text-pine" style={{ fontFamily: "var(--font-display)" }}>{count(s)}</p>
            <p className="text-muted">{LABEL[s]}</p>
          </Link>
        ))}
      </div>

      <form className="panel flex flex-wrap items-end gap-3" action="/admin/appointments">
        <label className="flex flex-col text-sm">Status
          <select name="status" defaultValue={status} className="field mt-1">
            {STATUSES.map((s) => <option key={s} value={s}>{s === "ALL" ? "All" : LABEL[s]}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-sm">When
          <select name="when" defaultValue={when} className="field mt-1">
            {Object.entries(WHEN).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="flex min-w-[14rem] flex-1 flex-col text-sm">Patient or psychologist
          <input name="q" defaultValue={q} className="field mt-1" placeholder="Name or email" maxLength={80} />
        </label>
        <button className="btn">Show</button>
      </form>

      <section className="panel overflow-x-auto">
        <p className="mb-3 text-muted">{total === 0 ? "No appointments match." : `${total} appointment${total === 1 ? "" : "s"}${pages > 1 ? `, page ${page} of ${pages}` : ""}`}</p>
        {rows.length > 0 && (
          <table className="w-full text-left text-[0.95rem]">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 pr-3">Session</th><th className="pr-3">Patient</th><th className="pr-3">Psychologist</th><th className="pr-3">Status</th><th className="pr-3">Booked</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b border-line align-top">
                  <td className="py-2 pr-3 font-bold">{formatDateTime(a.startsAt)}</td>
                  <td className="py-2 pr-3">{a.patient.name}<br /><span className="text-sm text-muted">{a.patient.email}</span></td>
                  <td className="py-2 pr-3"><Link className="text-pine underline" href={`/psychologists/${a.psychologist.id}`}>{a.psychologist.name}</Link></td>
                  <td className="py-2 pr-3">
                    <span className={`rounded-full px-2 py-0.5 text-sm ${TONE[a.status]}`}>{LABEL[a.status]}</span>
                    {a.status === "CANCELLED" && a.cancelledById && <p className="mt-1 text-xs text-muted">by {a.cancelledById === a.patientId ? "patient" : "psychologist"}</p>}
                  </td>
                  <td className="py-2 pr-3 text-sm text-muted">{formatDateTime(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {pages > 1 && (
          <nav className="mt-4 flex gap-3" aria-label="Pages">
            {page > 1 && <Link className="btn-quiet" href={link({ page: String(page - 1) })}>Previous</Link>}
            {page < pages && <Link className="btn-quiet" href={link({ page: String(page + 1) })}>Next</Link>}
          </nav>
        )}
      </section>
    </div>
  );
}
