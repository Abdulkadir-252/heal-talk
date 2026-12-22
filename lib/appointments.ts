// Pure rules about what each person may do with an appointment.
const MINUTE = 60_000;
export const JOIN_EARLY_MINUTES = 15;
export const JOIN_LATE_MINUTES = 10;
/** Patients can cancel up to this many hours before the start, so the psychologist can offer the time to someone else. */
export const CANCEL_NOTICE_HOURS = 5;

export type ApptLike = { status: "BOOKED" | "CANCELLED" | "COMPLETED"; startsAt: Date; endsAt: Date; patientId: string; psychologistId: string };

export function isParticipant(appt: ApptLike, userId: string): boolean {
  return appt.patientId === userId || appt.psychologistId === userId;
}

/** Video room opens 15 minutes before the start and closes 10 minutes after the end. */
export function canJoinSession(appt: ApptLike, userId: string, now: Date): { ok: true } | { ok: false; reason: string } {
  if (!isParticipant(appt, userId)) return { ok: false, reason: "This session belongs to someone else." };
  if (appt.status !== "BOOKED") return { ok: false, reason: `This session is ${appt.status.toLowerCase()}.` };
  if (now.getTime() < appt.startsAt.getTime() - JOIN_EARLY_MINUTES * MINUTE) return { ok: false, reason: "The room opens 15 minutes before the session." };
  if (now.getTime() > appt.endsAt.getTime() + JOIN_LATE_MINUTES * MINUTE) return { ok: false, reason: "This session has ended." };
  return { ok: true };
}

export function canCancel(appt: ApptLike, userId: string, now: Date): string | null {
  if (!isParticipant(appt, userId)) return "This appointment belongs to someone else.";
  if (appt.status !== "BOOKED") return "Only booked sessions can be cancelled.";
  if (now >= appt.startsAt) return "A session that has started can't be cancelled.";
  // Psychologists may cancel until the start (illness, emergencies); patients need to give notice.
  if (appt.patientId === userId && !canPatientStillCancel(appt.startsAt, now)) {
    return `Sessions can be cancelled up to ${CANCEL_NOTICE_HOURS} hours before they start. Please message your psychologist instead.`;
  }
  return null;
}

export function canPatientStillCancel(startsAt: Date, now: Date): boolean {
  return startsAt.getTime() - now.getTime() >= CANCEL_NOTICE_HOURS * 60 * MINUTE;
}

export function canComplete(appt: ApptLike, userId: string, now: Date): string | null {
  if (appt.psychologistId !== userId) return "Only the psychologist can mark a session as completed.";
  if (appt.status !== "BOOKED") return "Only booked sessions can be completed.";
  if (now < appt.startsAt) return "A session can be completed once it has started.";
  return null;
}
