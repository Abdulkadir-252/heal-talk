// Demo data. Safe to run again: it deletes every demo account (and, through cascades, their bookings
// and messages) and creates them fresh. Real accounts are never touched.
// Run: npm run db:seed
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../lib/demo.ts";
import { ensureOwnerAdmin } from "../lib/ownerAdmin.ts";
import { localParts, localToUtc, addDays } from "../lib/time.ts";

const prisma = new PrismaClient();

const weekdays = (days: number[], start: number, end: number) =>
  days.map((weekday) => ({ weekday, startMinute: start * 60, endMinute: end * 60 }));

const PSYCHOLOGISTS = [
  {
    email: "elif.demo@healtalk.app", name: "Dr. Elif Arslan", title: "Clinical Psychologist", years: 9, price: 1400,
    specialties: ["Anxiety", "Panic attacks", "Stress"], languages: ["Turkish", "English"],
    bio: "I help adults who live with worry, panic and burnout. We work with cognitive behavioural therapy (CBT): practical tools you practise between sessions, at a pace that feels safe.",
    hours: [...weekdays([1, 2, 3, 4, 5], 9, 13), ...weekdays([2, 4], 17, 21)],
  },
  {
    email: "mert.demo@healtalk.app", name: "Mert Kaya", title: "Counselling Psychologist", years: 6, price: 1100,
    specialties: ["Depression", "Self-esteem", "University students"], languages: ["Turkish", "English"],
    bio: "Many of the people I see are students or new graduates facing pressure, low mood or loneliness. Sessions are warm, structured and focused on small steps that add up.",
    hours: [...weekdays([1, 3, 5], 12, 18), ...weekdays([6], 10, 14)],
  },
  {
    email: "zeynep.demo@healtalk.app", name: "Dr. Zeynep Demir", title: "Couples and Family Therapist", years: 14, price: 1800,
    specialties: ["Relationships", "Family conflict", "Communication"], languages: ["Turkish"],
    bio: "I work with couples and families who feel stuck in the same arguments. Together we slow conversations down so each person feels heard, then build new patterns.",
    hours: weekdays([1, 2, 3, 4], 14, 20),
  },
  {
    email: "amina.demo@healtalk.app", name: "Amina Yusuf", title: "Trauma-Informed Therapist", years: 8, price: 1500,
    specialties: ["Trauma", "Grief", "Migration and adjustment"], languages: ["English", "Somali", "Arabic"],
    bio: "I support people carrying loss, difficult experiences, or the stress of building a life in a new country. Therapy with me is paced by you, with grounding skills first.",
    hours: [...weekdays([0, 2, 4], 10, 16), ...weekdays([6], 12, 17)],
  },
  {
    email: "can.demo@healtalk.app", name: "Can Öztürk", title: "Psychologist", years: 4, price: 900,
    specialties: ["Sleep", "Work stress", "Mindfulness"], languages: ["Turkish", "English"],
    bio: "If your mind won't switch off at night or work is taking over, we can build routines that help. I combine CBT for insomnia with mindfulness practice.",
    hours: weekdays([1, 2, 3, 4, 5], 18, 22),
  },
];

const PENDING = {
  email: "selin.demo@healtalk.app", name: "Selin Aydın", title: "Child Psychologist", years: 3, price: 1000,
  specialties: ["Children", "Parenting"], languages: ["Turkish"],
  bio: "I work with children aged 6 to 12 and their parents, using play and practical parenting plans.",
};

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  await prisma.user.deleteMany({ where: { isDemo: true } });

  const patient = await prisma.user.create({
    data: { email: DEMO_ACCOUNTS.patient, name: "Deniz (demo patient)", passwordHash, role: "PATIENT", isDemo: true },
  });

  const psychs = [];
  for (const p of PSYCHOLOGISTS) {
    psychs.push(await prisma.user.create({
      data: {
        email: p.email, name: p.name, passwordHash, role: "PSYCHOLOGIST", isDemo: true,
        psychologist: {
          create: {
            title: p.title, bio: p.bio, specialties: p.specialties, languages: p.languages, sessionPrice: p.price,
            yearsExperience: p.years, licenseNumber: `DEMO-${p.years}${p.price}`, verification: "APPROVED",
            availability: { create: p.hours },
          },
        },
      },
    }));
  }
  await prisma.user.create({
    data: {
      email: PENDING.email, name: PENDING.name, passwordHash, role: "PSYCHOLOGIST", isDemo: true,
      psychologist: {
        create: {
          title: PENDING.title, bio: PENDING.bio, specialties: PENDING.specialties, languages: PENDING.languages,
          sessionPrice: PENDING.price, yearsExperience: PENDING.years, licenseNumber: "DEMO-PENDING", verification: "PENDING",
          availability: { create: weekdays([1, 3], 10, 14) },
        },
      },
    },
  });

  // A history for the demo patient: two past sessions, one upcoming, a conversation and mood check-ins.
  const elif = psychs[0];
  const today = localParts(new Date()).dateKey;
  const at = (daysFromToday: number, hour: number) => localToUtc(addDays(today, daysFromToday), hour * 60);
  const session = (start: Date, status: "COMPLETED" | "BOOKED", reason: string) => ({
    patientId: patient.id, psychologistId: elif.id, startsAt: start, endsAt: new Date(start.getTime() + 50 * 60_000), status, reason,
  });
  await prisma.appointment.createMany({
    data: [
      session(at(-14, 10), "COMPLETED", "Panic attacks on the metro"),
      session(at(-7, 10), "COMPLETED", "Follow-up"),
      session(at(7, 10), "BOOKED", "Follow-up"),
    ],
  });

  const conv = await prisma.conversation.create({ data: { patientId: patient.id, psychologistId: elif.id } });
  const lines: [string, string, number][] = [
    [patient.id, "Hi Dr. Arslan, I tried the breathing exercise on the metro this morning.", 50],
    [elif.id, "That's a big step. How did it go, and how strong was the anxiety from 0 to 10?", 48],
    [patient.id, "About a 6 at the start, maybe 4 after a few minutes. I stayed on until my stop.", 47],
    [elif.id, "Staying until your stop is exactly the practice. Let's look at your notes in our next session.", 46],
  ];
  for (const [senderId, body, hoursAgo] of lines) {
    await prisma.message.create({
      data: { conversationId: conv.id, senderId, body, createdAt: new Date(Date.now() - hoursAgo * 3_600_000), readAt: new Date() },
    });
  }
  await prisma.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: new Date(Date.now() - 46 * 3_600_000) } });

  const moods = [2, 3, 2, 3, 4, 3, 4, 4, 3, 4, 5, 4, 4, 5];
  await prisma.moodEntry.createMany({
    data: moods.map((mood, i) => ({ userId: patient.id, mood, createdAt: new Date(Date.now() - (moods.length - i) * 86_400_000) })),
  });

  console.log(`Seeded demo data: 1 patient, ${psychs.length + 1} psychologists.`);
  // The real admin is never a demo account: it comes from ADMIN_EMAIL and ADMIN_PASSWORD.
  console.log(await ensureOwnerAdmin(prisma));
}

main().finally(() => prisma.$disconnect());
