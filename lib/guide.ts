// The site guide: the chat bubble on every page. It welcomes visitors and explains how Heal Talk works.
// With ANTHROPIC_API_KEY set it answers with Claude; without it, it answers from the facts below,
// so the guide always works. It is not the wellbeing assistant and gives no mental-health advice.
import { CANCEL_NOTICE_HOURS } from "./appointments.ts";

export const GUIDE_MODEL = "claude-opus-5-6";

export const GUIDE_WELCOME =
  "Hi, welcome to Heal Talk. I'm the site guide. I can explain how booking works, help you find a psychologist, " +
  "or show you around. What would you like to know?";

export const GUIDE_STARTERS = ["How do I book a session?", "How do video sessions work?", "Can I cancel?", "Is it private?", "I'm a psychologist"];

const FACTS = {
  book: "To book: open Find a psychologist, pick someone whose specialties and languages suit you, choose a free 50-minute time in their calendar (Turkey time) and confirm. You need a free patient account first. The psychologist gets a message straight away.",
  find: "Find a psychologist lists every verified psychologist with their specialties, languages, years of experience and session price. You can filter by specialty and language, and open a profile to see their free times.",
  cancel: `You can cancel a booked session from Sessions up to ${CANCEL_NOTICE_HOURS} hours before it starts, and your psychologist is told straight away. Closer to the start, please message your psychologist instead.`,
  video: "Sessions happen by video in your browser, with no app to install. The room opens 15 minutes before the start: go to Sessions and press Join video session. Video goes directly between you and your psychologist (peer to peer).",
  price: "Each psychologist sets their own price for a 50-minute session, shown in Turkish lira on their profile and in the list.",
  privacy: "Your sessions and messages are visible only to you and your psychologist. Passwords are hashed, the session cookie can't be read by scripts, and video goes directly between the two of you. From your profile you can download all your data or delete your account at any time.",
  account: "Create account is at the top right. Patients can book straight away. Psychologists enter their title and licence number, and an administrator verifies them before they appear in the list.",
  psychologist: "Psychologists create an account with their licence number. After an administrator verifies it, they set their weekly hours and public profile, get a message whenever someone books, and meet patients by video.",
  messages: "After you book, you and your psychologist can message each other in Messages. Messages arrive instantly while you're both online.",
  language: "Psychologists list the languages they work in, such as Turkish, English and Arabic. Filter by language in Find a psychologist, and set your preferred language in your profile.",
  assistant: "Signed-in patients also have a wellbeing assistant (Assistant in the menu) for support between sessions. It is not a therapist.",
  hours: "Each psychologist sets their own weekly hours, so free times differ. Times are always shown in Turkey time (UTC+3).",
} as const;

const TOPICS: [keyof typeof FACTS, RegExp][] = [
  ["psychologist", /i('| a)?m a (psycholog|therap|doctor)|psikolog olarak|join as|for psychologists|work (here|with you)/],
  ["cancel", /cancel|iptal|reschedul|change my (session|appointment)/],
  ["video", /video|camera|kamera|call|görüntülü|join (the|a|my)? ?(video|session|call|room)|room|online session/],
  ["price", /price|cost|fee|pay|how much|ücret|fiyat|lira|\btl\b/],
  ["privacy", /privacy|private|secure|security|safe|confiden|gizli|güvenli|data|kvkk|gdpr/],
  ["book", /book|appointment|randevu|schedule|reserve|session/],
  ["find", /find|search|choose|which psycholog|specialt|doctor|therapist|psikolog/],
  ["account", /sign ?up|register|account|log ?in|sign ?in|kayıt|hesap|password/],
  ["messages", /message|chat|mesaj|write to/],
  ["language", /language|dil|english|turkish|türkçe|arabic|somali/],
  ["assistant", /assistant|\bai\b|bot|asistan/],
  ["hours", /hour|time|when|available|müsait|saat/],
];

/** Answers from the built-in facts. Used when the AI isn't configured. */
export function guideReply(question: string): string {
  // Both lowercase forms: Turkish turns "I" into a dotless "ı", which would break English matches.
  const q = `${question.toLowerCase()} ${question.toLocaleLowerCase("tr-TR")}`;
  if (/^(hi|hello|hey|merhaba|selam|salam)\b/.test(question.trim().toLowerCase())) return GUIDE_WELCOME;
  if (/thank|teşekkür|sağ ?ol/.test(q)) return "You're welcome. If you need anything else, I'm here.";
  const hits = TOPICS.filter(([, re]) => re.test(q)).map(([k]) => FACTS[k]);
  if (hits.length) return hits.slice(0, 2).join("\n\n");
  return "I can help with booking, finding a psychologist, video sessions, cancelling, prices, privacy and accounts. " +
    "Try asking, for example, \"How do I book a session?\". If you're struggling right now, the Get help now page lists who to call.";
}

export function guideSystem(viewer: string): string {
  return `You are the site guide for Heal Talk, an online platform where people in Turkey book 50-minute video sessions with licensed psychologists.
Your job: welcome visitors, explain how the site works, and point them to the right page. You are not a therapist and give no mental-health advice; for that, suggest booking a session or, for signed-in patients, the Assistant page.

Facts about the site (only state these; if something isn't covered, say you're not sure and suggest the page most likely to help):
${Object.values(FACTS).map((f) => `- ${f}`).join("\n")}
- Pages: Find a psychologist (/psychologists), Sessions (/appointments), Messages (/messages), Profile (/settings), Get help now (/help), Privacy (/privacy), Create account (/register), Sign in (/login).
- Heal Talk is not an emergency service. In danger, call 112 in Turkey.

The person you're talking to: ${viewer}.
Keep replies to 1 to 4 short sentences, friendly and plain, no headings or lists. Reply in the language they write in. Never ask for health details, passwords or payment information.`;
}
