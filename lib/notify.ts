import type { PrismaClient } from "@prisma/client";
import { emitTo } from "./emit.ts";
import { sendEmail } from "./mailer.ts";
import { formatDateTime } from "./time.ts";

type Note = {
  kind: "BOOKED" | "CANCELLED" | "APPLICATION" | "VERIFIED";
  title: string;
  body: string;
  link: string;
  /** What the email says, when it should say less than the app (email is not end-to-end private). */
  emailBody?: string;
};

/** Saves an in-app notification, pushes it live to the person's open tabs, and emails it if email is set up. */
export async function notify(prisma: PrismaClient, userId: string, note: Note): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, isDemo: true } });
  if (!user) return;
  const { emailBody, ...inApp } = note;
  const saved = await prisma.notification.create({ data: { userId, ...inApp } });
  emitTo(`user:${userId}`, "notifications:new", { id: saved.id, title: note.title, body: note.body, link: note.link });
  if (!user.isDemo) void sendEmail(user.email, note.title, emailBody ?? note.body, note.link);
}

export function bookingNotes(a: { startsAt: Date; reason: string | null }, patientName: string, psychologistName: string) {
  const when = `${formatDateTime(a.startsAt)} (Turkey time)`;
  return {
    toPsychologist: {
      kind: "BOOKED" as const,
      title: `New appointment: ${patientName}, ${when}`,
      body: `${patientName} booked a 50-minute session with you on ${when}.${a.reason ? ` They'd like to talk about: "${a.reason}"` : ""} It's in your schedule now.`,
      link: "/appointments",
      // The patient's reason stays in the app: it is health information and email is not private enough.
      emailBody: `${patientName} booked a 50-minute session with you on ${when}. Sign in to Heal Talk to see the details.`,
    },
    toPatient: {
      kind: "BOOKED" as const,
      title: `Booked: ${psychologistName}, ${when}`,
      body: `Your session with ${psychologistName} is booked for ${when}. The video room opens 15 minutes before. You can cancel up to 5 hours before the start.`,
      link: "/appointments",
    },
  };
}

export function cancellationNote(a: { startsAt: Date }, cancelledBy: string) {
  const when = `${formatDateTime(a.startsAt)} (Turkey time)`;
  return {
    kind: "CANCELLED" as const,
    title: `Cancelled: session on ${when}`,
    body: `${cancelledBy} cancelled the session on ${when}. That time is free again.`,
    link: "/appointments",
  };
}
