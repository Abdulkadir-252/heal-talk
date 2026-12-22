import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/PsychCard.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { photoUrl } from "@/lib/photo.ts";
import { formatDateTime } from "@/lib/time.ts";

export const metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  if (me.role === "ADMIN") redirect("/admin");
  const convs = await prisma.conversation.findMany({
    where: me.role === "PATIENT" ? { patientId: me.id } : { psychologistId: me.id },
    orderBy: { lastMessageAt: "desc" },
    include: {
      patient: { select: { name: true } }, psychologist: { select: { name: true, psychologist: { select: { photoUpdatedAt: true } } } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { messages: { where: { senderId: { not: me.id }, readAt: null } } } },
    },
  });
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-3xl font-bold">Messages</h1>
      <p className="mb-5 text-muted">Private between you and {me.role === "PATIENT" ? "your psychologist" : "your patients"}. For urgent help, don't wait for a reply: call 112.</p>
      {convs.length ? (
        <ul className="panel divide-y divide-line p-0">
          {convs.map((c) => {
            const other = me.role === "PATIENT" ? c.psychologist.name : c.patient.name;
            const last = c.messages[0];
            return (
              <li key={c.id}>
                <Link href={`/messages/${c.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-mist">
                  <Avatar name={other} size={44} src={me.role === "PATIENT" ? photoUrl(c.psychologistId, c.psychologist.psychologist?.photoUpdatedAt) : null} />
                  <div className="min-w-0 flex-1">
                    <p className="flex justify-between gap-2"><b>{other}</b>{last && <span className="text-sm text-muted">{formatDateTime(last.createdAt)}</span>}</p>
                    <p className="truncate text-muted">{last ? last.body : "No messages yet"}</p>
                  </div>
                  {c._count.messages > 0 && <span className="rounded-full bg-lilac px-2 text-sm font-bold text-white">{c._count.messages}<span className="sr-only"> unread</span></span>}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <p className="panel">No conversations yet. {me.role === "PATIENT" && <>Open a psychologist's profile and press “Message”.</>}</p>}
    </div>
  );
}
