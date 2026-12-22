import { createLimiter } from "./rateLimit.ts";

export const loginLimiter = createLimiter({ limit: 10, windowMs: 15 * 60_000 }); // per IP
export const registerLimiter = createLimiter({ limit: 5, windowMs: 60 * 60_000 }); // per IP
export const messageLimiter = createLimiter({ limit: 30, windowMs: 60_000 }); // per user
export const assistantLimiter = createLimiter({ limit: 20, windowMs: 60 * 60_000 }); // per user
export const guideLimiter = createLimiter({ limit: 30, windowMs: 60 * 60_000 }); // per IP: the site guide needs no sign-in
export const bookingLimiter = createLimiter({ limit: 20, windowMs: 60 * 60_000 }); // per user
