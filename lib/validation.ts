import { z } from "zod";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);

export const registerSchema = z.object({
  name: text(2, 80),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(10, "Use at least 10 characters.").max(200),
  role: z.enum(["PATIENT", "PSYCHOLOGIST"]),
  title: text(2, 80).optional(),
  licenseNumber: text(3, 40).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

export const bookSchema = z.object({
  psychologistId: z.string().min(1).max(60),
  startsAt: z.string().datetime({ offset: true }),
  reason: text(0, 500).optional(),
});

export const appointmentActionSchema = z.object({ action: z.enum(["cancel", "complete"]) });

export const messageSchema = z.object({ body: text(1, 2000) });

export const openConversationSchema = z.object({ withUserId: z.string().min(1).max(60) });

export const moodSchema = z.object({ mood: z.number().int().min(1).max(5), note: text(0, 500).optional() });

export const profileSchema = z.object({
  title: text(2, 80),
  bio: text(20, 2000),
  specialties: z.array(text(2, 40)).min(1).max(8),
  languages: z.array(text(2, 30)).min(1).max(6),
  sessionPrice: z.number().int().min(0).max(100_000),
  yearsExperience: z.number().int().min(0).max(60),
});

export const availabilitySchema = z.object({
  rules: z.array(z.object({
    weekday: z.number().int().min(0).max(6),
    startMinute: z.number().int().min(0).max(1440),
    endMinute: z.number().int().min(0).max(1440),
  })).max(30),
});

export const assistantSchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: text(1, 4000) })).min(1).max(20),
});

export const accountSchema = z.object({
  name: text(2, 80),
  phone: z.string().trim().max(20).regex(/^[+\d\s()-]*$/, "Use digits, spaces and + only.").optional(),
  language: text(0, 30).optional(),
});

export const guideSchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: text(1, 1000) })).min(1).max(12),
});

export const verifySchema = z.object({ decision: z.enum(["APPROVED", "REJECTED"]) });
export const userStatusSchema = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) });
