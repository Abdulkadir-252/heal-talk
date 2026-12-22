import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { route } from "@/lib/http.ts";

// Everything Heal Talk stores about you, as one JSON file (data portability under KVKK / GDPR).
export const GET = route(async () => {
  const me = await requireUser();
  const data = await prisma.user.findUniqueOrThrow({
    where: { id: me.id },
    select: {
      id: true, email: true, name: true, role: true, phone: true, language: true, createdAt: true,
      psychologist: { include: { availability: true } },
      patientAppointments: true, psychologistAppts: true, moodEntries: true, notifications: true,
      messages: { select: { conversationId: true, body: true, createdAt: true } },
    },
  });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json", "content-disposition": 'attachment; filename="heal-talk-my-data.json"' },
  });
});
