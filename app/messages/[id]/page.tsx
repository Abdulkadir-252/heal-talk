import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Chat } from "@/components/Chat.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";

export const dynamic = "force-dynamic";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  const { id } = await params;
  const conv = await prisma.conversation.findUnique({
    where: { id },
    include: { patient: { select: { id: true, name: true } }, psychologist: { select: { id: true, name: true } } },
  });
  if (!conv || (conv.patientId !== me.id && conv.psychologistId !== me.id)) notFound();
  const other = conv.patientId === me.id ? conv.psychologist : conv.patient;
  return (
    <div className="mx-auto max-w-3xl">
      <p className="mb-2"><Link className="text-pine underline" href="/messages">All messages</Link></p>
      <h1 className="mb-4 text-2xl font-bold">{other.name}</h1>
      <Chat conversationId={id} meId={me.id} otherName={other.name} />
    </div>
  );
}
