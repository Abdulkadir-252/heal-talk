# Heal Talk

An online therapy platform: find a licensed psychologist, book a 50-minute session, message them between sessions, and meet by video in the browser.

**Live demo:** https://heal-talk.onrender.com (free hosting: the first visit after a quiet spell takes about a minute to wake up)

On the sign-in page you can open a demo patient, a demo psychologist or a demo admin in one click. The demo psychologists are fictional, and demo data resets on every deploy.

[![CI](https://github.com/Abdulkadir-252/heal-talk/actions/workflows/ci.yml/badge.svg)](https://github.com/Abdulkadir-252/heal-talk/actions/workflows/ci.yml)

## Background

Heal Talk started as my graduation project at Ostim Technical University (2025–2026), built by a five-person Scrum team where I was Lead Developer. That version was never deployed. This repository is a solo rebuild from scratch in 2026, made with AI-assisted development, so that the platform is live, tested and public.

## What it does

| For | Features |
|---|---|
| Patients | Search psychologists by specialty and language; book from real free times; cancel; live chat with typing and "seen" indicators; peer-to-peer video sessions with screen sharing, full screen, a connection-quality indicator and a session timer; a site guide that answers in English or Turkish and suggests matching psychologists with their next free time; daily mood check-ins with a 14-day chart; box-breathing exercise; an AI wellbeing assistant (Claude); download or delete all their data |
| Psychologists | Sign up with a licence number and wait for verification; edit their public profile, profile photo and weekly hours; see today's sessions; chat with their patients; run video sessions; mark sessions completed |
| Admins | Approve or reject psychologists; suspend and reactivate accounts; platform stats; an audit log of admin actions |
| Everyone | Crisis safety: words that suggest self-harm, in English or Turkish, always bring up Turkey's emergency number 112, in chat, mood notes and the assistant, whether or not the AI is switched on |

## How it works

```
Browser ──HTTPS──► Node.js (server.ts)
                    ├─ Next.js 15 App Router: pages + REST API routes
                    └─ Socket.io: chat events, typing, WebRTC signalling
                          │
                          ▼
                    PostgreSQL (Prisma ORM)

Browser ◄──── WebRTC video and audio (peer to peer, encrypted) ────► Browser
```

- **One process, one port.** A custom `server.ts` runs Next.js and Socket.io together, so the same httpOnly session cookie (a signed JWT) authenticates pages, API calls and sockets.
- **Booking can't double-book.** The availability check and the insert run in one SERIALIZABLE Postgres transaction with retries. The tests fire ten bookings for the same slot at once and expect exactly one to succeed.
- **Scheduling in Turkey time.** Psychologists set weekly openings; free 50-minute slots are computed from openings minus existing bookings, at least 1 hour ahead and at most 4 weeks ahead (`lib/slots.ts`).
- **Video never touches the server.** Socket.io relays only the WebRTC offer, answer and network candidates. The room opens 15 minutes before the start, admits only the two participants, and reconnects if one of them drops. TURN can be added with environment variables for strict networks.
- **AI assistant.** Streams replies from Claude (`claude-opus-5-6`) with a system prompt that keeps it supportive, short and non-clinical, plus server-side safety fallbacks. Conversations aren't stored.
- **Security.** bcrypt password hashes, rate limits on sign-in, sign-up, messages and the assistant, Zod validation on every input, role checks on every route and socket event, security headers, a read-only demo admin, and account deletion that cascades through every table.

## Tests

| Suite | What it checks | Count |
|---|---|---|
| `npm test` | Slot maths, booking rules, join window, cancel and complete rules, crisis detection (English and Turkish), rate limiter, site guide answers and recommendations (English and Turkish), call-quality rating, photo checks | 45 |
| `scripts/e2e.sh` | The HTTP API against a real server and Postgres: sign-up, sign-in, booking, conflicts, permissions, messaging, crisis replies, admin, data export, account deletion | 87 |
| `npm run test:realtime` | Socket auth, live chat and typing, video signalling, room access, and ten simultaneous bookings for one slot | 17 |
| `npm run test:video` | A real video call: two Chromium browsers with fake cameras join the same room and must see each other's video | 4 |

GitHub Actions runs all of them on every push against PostgreSQL 17, then builds the Docker image.

## Run it locally

Needs Node.js 24. No database to install: `db:local` runs real Postgres compiled to WebAssembly (PGlite).

```bash
npm install
cp .env.example .env
npm run db:local          # leave this running in its own terminal
npx prisma migrate deploy
npm run db:seed
npm run dev               # http://localhost:3000
```

## Deploy

`render.yaml` is a Render Blueprint for one free web service. Create a free Postgres database on Neon, then create the Blueprint on Render and paste the Neon connection string as `DATABASE_URL`. `AUTH_SECRET` is generated for you; `ANTHROPIC_API_KEY` is optional and switches on the assistant. Every start runs migrations and resets the demo data.

## Tech

Next.js 15, React 19, TypeScript, Tailwind CSS 4, Node.js 24, Socket.io, WebRTC, PostgreSQL, Prisma, Zod, jose (JWT), bcrypt, Anthropic Claude API, Playwright, GitHub Actions, Docker, Render, Neon.

## Not included

Payments, email notifications and session notes for psychologists are out of scope for this version. Prices are shown for information only.

## License

MIT
