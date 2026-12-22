import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminAction } from "@/components/AdminActions.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { formatDateTime } from "@/lib/time.ts";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  if (me.role !== "ADMIN") redirect("/dashboard");
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const [pending, users, counts, audit] = await Promise.all([
    prisma.psychologistProfile.findMany({ where: { verification: "PENDING" }, include: { user: { select: { name: true, email: true, createdAt: true } } } }),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 50, select: { id: true, name: true, email: true, role: true, status: true, isDemo: true, createdAt: true } }),
    Promise.all([
      prisma.user.count({ where: { role: "PATIENT" } }),
      prisma.psychologistProfile.count({ where: { verification: "APPROVED" } }),
      prisma.appointment.count({ where: { createdAt: { gte: weekAgo } } }),
      prisma.message.count({ where: { createdAt: { gte: weekAgo } } }),
    ]),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { actor: { select: { name: true } } } }),
  ]);
  const stats = [["Patients", counts[0]], ["Verified psychologists", counts[1]], ["Bookings this week", counts[2]], ["Messages this week", counts[3]]] as const;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Admin</h1>
        <Link href="/admin/appointments" className="btn">See all appointments</Link>
      </div>
      {me.isDemo && <p className="ok">Demo admin: you can see everything, but buttons won't change anything.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => <div key={label} className="panel"><p className="text-3xl font-bold text-pine" style={{ fontFamily: "var(--font-display)" }}>{value}</p><p className="text-muted">{label}</p></div>)}
      </div>
      <section className="panel">
        <h2 className="mb-3 text-xl font-bold">Waiting for verification ({pending.length})</h2>
        {pending.length ? (
          <ul className="divide-y divide-line">
            {pending.map((p) => (
              <li key={p.userId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div><p className="font-bold">{p.user.name}, {p.title}</p><p className="text-sm text-muted">{p.user.email}, licence {p.licenseNumber}, joined {formatDateTime(p.user.createdAt)}</p></div>
                <div className="flex gap-2">
                  <AdminAction url={`/api/admin/psychologists/${p.userId}`} body={{ decision: "APPROVED" }} label="Approve" />
                  <AdminAction url={`/api/admin/psychologists/${p.userId}`} body={{ decision: "REJECTED" }} label="Reject" danger />
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">Nobody is waiting.</p>}
      </section>
      <section className="panel overflow-x-auto">
        <h2 className="mb-3 text-xl font-bold">Newest users</h2>
        <table className="w-full text-left text-[0.95rem]">
          <thead><tr className="border-b border-line text-muted"><th className="py-2 pr-3">Name</th><th className="pr-3">Email</th><th className="pr-3">Role</th><th className="pr-3">Status</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line">
                <td className="py-2 pr-3">{u.name}</td><td className="pr-3">{u.email}</td>
                <td className="pr-3">{u.role.charAt(0) + u.role.slice(1).toLowerCase()}</td>
                <td className="pr-3">{u.status === "ACTIVE" ? "Active" : <span className="text-alert">Suspended</span>}</td>
                <td className="py-2 text-right">{u.id !== me.id && <AdminAction url={`/api/admin/users/${u.id}`} body={{ status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" }} label={u.status === "ACTIVE" ? "Suspend" : "Reactivate"} danger={u.status === "ACTIVE"} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel">
        <h2 className="mb-3 text-xl font-bold">Recent admin actions</h2>
        {audit.length ? <ul className="space-y-1">{audit.map((a) => <li key={a.id}>{formatDateTime(a.createdAt)}: {a.actor.name} did <code>{a.action}</code></li>)}</ul> : <p className="text-muted">No actions yet.</p>}
      </section>
    </div>
  );
}
