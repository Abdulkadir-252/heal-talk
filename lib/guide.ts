// The site guide: the chat bubble on every page. It welcomes visitors and explains how Heal Talk works.
// With ANTHROPIC_API_KEY set it answers with Claude; without it, it answers from the facts below,
// so the guide always works. It is not the wellbeing assistant and gives no mental-health advice.
import { CANCEL_NOTICE_HOURS } from "./appointments.ts";

export const GUIDE_MODEL = "claude-opus-5-6";

export const GUIDE_WELCOME =
  "Hi, welcome to Heal Talk. I'm the site guide. I can explain how booking works, help you find a psychologist, " +
  "or show you around. What would you like to know?";

export const GUIDE_WELCOME_TR =
  "Merhaba, Heal Talk'a hoş geldiniz. Ben site rehberiyim. Randevunun nasıl alındığını anlatabilir, size uygun bir psikolog " +
  "bulmanıza yardım edebilir ya da sitede yolunuzu gösterebilirim. Ne öğrenmek istersiniz?";

export const GUIDE_STARTERS = ["Help me find a psychologist for anxiety", "How do I book a session?", "How do video sessions work?", "Can I cancel?", "Is it private?", "I'm a psychologist"];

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

const FACTS_TR: Record<keyof typeof FACTS, string> = {
  book: "Randevu almak için “Find a psychologist” sayfasını açın, uzmanlık alanları ve dilleri size uyan birini seçin, takviminden boş bir 50 dakikalık saat seçin (Türkiye saati) ve onaylayın. Önce ücretsiz bir danışan hesabı açmanız gerekir. Psikolog hemen bilgilendirilir.",
  find: "“Find a psychologist” sayfasında doğrulanmış tüm psikologlar uzmanlık alanları, konuştukları diller, deneyim yılları ve seans ücretleriyle listelenir. Uzmanlık alanına ve dile göre filtreleyebilir, boş saatleri görmek için bir profili açabilirsiniz.",
  cancel: `Randevunuzu başlamasına ${CANCEL_NOTICE_HOURS} saat kalana kadar “Sessions” sayfasından iptal edebilirsiniz; psikoloğunuz hemen bilgilendirilir. Daha yakın bir zamanda lütfen psikoloğunuza mesaj yazın.`,
  video: "Seanslar tarayıcınızda görüntülü olarak yapılır, uygulama yüklemeniz gerekmez. Oda başlangıçtan 15 dakika önce açılır: “Sessions” sayfasına gidip “Join video session” düğmesine basın. Görüntü ve ses doğrudan sizinle psikoloğunuz arasında iletilir (eşler arası).",
  price: "Her psikolog 50 dakikalık seansın ücretini kendisi belirler; ücret Türk lirası olarak profilinde ve listede görünür.",
  privacy: "Seanslarınızı ve mesajlarınızı yalnızca siz ve psikoloğunuz görebilirsiniz. Şifreler özetlenerek (hash) saklanır, oturum çerezi betiklerce okunamaz ve görüntü doğrudan ikiniz arasında iletilir. “Profile” sayfasından tüm verilerinizi indirebilir ya da hesabınızı istediğiniz zaman silebilirsiniz.",
  account: "“Create account” düğmesi sağ üstte. Danışanlar hemen randevu alabilir. Psikologlar unvanlarını ve lisans numaralarını girer; listede görünmeden önce bir yönetici bunu doğrular.",
  psychologist: "Psikologlar lisans numaralarıyla hesap oluşturur. Bir yönetici doğruladıktan sonra haftalık çalışma saatlerini ve herkese açık profillerini düzenler, biri randevu aldığında mesaj alır ve danışanlarıyla görüntülü görüşür.",
  messages: "Randevu aldıktan sonra psikoloğunuzla “Messages” sayfasından yazışabilirsiniz. İkiniz de çevrimiçiyken mesajlar anında ulaşır.",
  language: "Psikologlar çalıştıkları dilleri (Türkçe, İngilizce, Arapça gibi) listeler. “Find a psychologist” sayfasında dile göre filtreleyebilir, tercih ettiğiniz dili “Profile” sayfasından seçebilirsiniz.",
  assistant: "Giriş yapan danışanların seanslar arasında destek için bir iyi oluş asistanı da vardır (menüde “Assistant”). Asistan bir terapist değildir.",
  hours: "Her psikolog kendi haftalık çalışma saatlerini belirler, bu yüzden boş saatler farklıdır. Saatler her zaman Türkiye saatiyle (UTC+3) gösterilir.",
};

const TOPICS: [keyof typeof FACTS, RegExp][] = [
  ["psychologist", /i('| a)?m a (psycholog|therap|doctor)|psikolog olarak|join as|for psychologists|work (here|with you)/],
  ["cancel", /cancel|iptal|reschedul|change my (session|appointment)/],
  ["video", /video|camera|kamera|call|görüntülü|görüşme|join (the|a|my)? ?(video|session|call|room)|room|online session/],
  ["price", /price|cost|fee|pay|how much|ücret|fiyat|lira|\btl\b/],
  ["privacy", /privacy|private|secure|security|safe|confiden|gizli|güvenli|data|kvkk|gdpr/],
  ["book", /book|appointment|randevu|schedule|reserve|session|seans/],
  ["find", /find|search|choose|which psycholog|specialt|doctor|therapist|psikolog|bul|ara(m|y)|seç|uzman/],
  ["account", /sign ?up|register|account|log ?in|sign ?in|kayıt|hesap|password|şifre|giriş|üye/],
  ["messages", /message|chat|mesaj|write to/],
  ["language", /language|dil|english|turkish|türkçe|arabic|somali/],
  ["assistant", /assistant|\bai\b|bot|asistan/],
  ["hours", /hour|time|when|available|müsait|saat/],
];

/** A listed psychologist as the guide sees them: public profile facts and the next free time. */
export type GuidePsych = {
  id: string; name: string; title: string; specialties: string[]; languages: string[];
  price: number; years: number; isDemo: boolean; nextFree: Date | null;
};

// What people say, in English and Turkish, mapped to words that appear in psychologists' specialties.
const NEEDS: [RegExp, RegExp][] = [
  [/anxi|panic|worr|nervous|kayg|endişe|panik/, /anxi|panic/],
  [/depress|sad|low mood|hopeless|empty|depresyon|mutsuz|üzgün/, /depress|self-esteem/],
  [/stress|burn ?out|overwhelm|work|job|stres|tükenmiş|iş /, /stress|work|burn/],
  [/sleep|insomnia|uyku|uyuyam/, /sleep/],
  [/couple|relationship|partner|marri|divorc|family|ilişki|evlilik|çift|aile|boşan/, /relationship|couple|family|communication/],
  [/trauma|abuse|ptsd|accident|war|travma|istismar|savaş/, /trauma/],
  [/grief|loss|died|death|bereave|yas|kayıp|vefat/, /grief|loss/],
  [/child|kid|\bsons?\b|daughter|parent|teen|çocu|ebeveyn|oğl|kızım/, /child|parent|teen/],
  [/confiden|self.?esteem|özgüven/, /self-esteem|confidence/],
  [/student|exam|university|öğrenci|sınav|üniversite/, /student|exam/],
  [/migra|refugee|moved|abroad|göç|mülteci/, /migration|adjust/],
  [/mindful|meditat|farkındalık/, /mindful/],
];
const LANGS: [RegExp, string][] = [
  [/english|ingilizce/, "English"], [/turkish|türkçe/, "Turkish"], [/arabic|arapça/, "Arabic"],
  [/somali/, "Somali"], [/german|almanca/, "German"], [/french|fransızca/, "French"], [/kurdish|kürtçe/, "Kurdish"],
];

function lower(s: string): string {
  // Both lowercase forms: Turkish turns "I" into a dotless "ı", which would break English matches.
  return `${s.toLowerCase()} ${s.toLocaleLowerCase("tr-TR")}`;
}

/** True when the message reads as Turkish: Turkish letters or common Turkish words. */
export function isTurkish(text: string): boolean {
  // Plain lowercasing: the Turkish locale would turn an English "I" into the Turkish letter "ı".
  const t = text.toLowerCase();
  return /[ğışçöü]/.test(t) || /(^|[^a-z])(merhaba|selam|nasıl|nasil|nedir|için|icin|var mı|mı|mi|mu|mü|ve|bir|yok|istiyorum|arıyorum|ariyorum|randevu\w*|psikolog\w*|seans\w*|iptal|edebilir\w*|alabilir\w*|miyim|misin|musun|nerede|hangi|neden|nasıl\w*|nasil\w*|ücret|ucret|teşekkür|tesekkur|lütfen|lutfen|yardım|yardim)([^a-z]|$)/.test(t);
}

function when(d: Date | null, tr = false): string {
  if (!d) return tr ? "önümüzdeki iki hafta boş saati yok" : "no free time in the next two weeks";
  if (tr) {
    const f = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    return `ilk boş saat ${f.format(d)} (Türkiye saati)`;
  }
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return `next free ${f.format(d)} (Turkey time)`;
}

function describe(p: GuidePsych, tr = false): string {
  if (tr) {
    return `${p.name}, ${p.title}${p.isDemo ? " (örnek profil)" : ""}: ${p.specialties.join(", ")}; konuştuğu diller: ${p.languages.join(", ")}; ` +
      `${p.years} yıl deneyim; seans başına ${p.price} TL; ${when(p.nextFree, true)}. Profil: /psychologists/${p.id}`;
  }
  return `${p.name}, ${p.title}${p.isDemo ? " (example profile)" : ""}: ${p.specialties.join(", ")}; speaks ${p.languages.join(", ")}; ` +
    `${p.years} years' experience; ${p.price} TL per session; ${when(p.nextFree)}. Profile: /psychologists/${p.id}`;
}

/** Psychologists whose specialties or languages match what the person wrote, best first. */
export function recommend(question: string, dir: GuidePsych[], max = 3): GuidePsych[] {
  const q = lower(question);
  const needs = NEEDS.filter(([said]) => said.test(q)).map(([, spec]) => spec);
  const langs = LANGS.filter(([said]) => said.test(q)).map(([, l]) => l);
  if (!needs.length && !langs.length) return [];
  const scored = dir.map((p) => {
    const specs = p.specialties.join(" ").toLowerCase();
    const need = needs.filter((re) => re.test(specs)).length;
    const lang = langs.filter((l) => p.languages.includes(l)).length;
    return { p, need, lang };
  }).filter((s) => (needs.length ? s.need > 0 : true) && (langs.length ? s.lang > 0 : true));
  scored.sort((a, b) => b.need - a.need || Number(a.p.isDemo) - Number(b.p.isDemo) ||
    (a.p.nextFree?.getTime() ?? Infinity) - (b.p.nextFree?.getTime() ?? Infinity));
  return scored.slice(0, max).map((s) => s.p);
}

/** The directory as plain lines for the AI's instructions. */
export function directoryText(dir: GuidePsych[]): string {
  return dir.length ? dir.map((p) => `- ${describe(p)}`).join("\n") : "- (No psychologists are listed right now.)";
}

/** Answers from the built-in facts and the live directory. Used when the AI isn't configured. */
export function guideReply(question: string, dir: GuidePsych[] = []): string {
  const q = lower(question);
  const tr = isTurkish(question);
  const greet = question.trim().toLocaleLowerCase("tr-TR");
  if (/^(merhaba|selam)([^a-zçğıöşü]|$)/.test(greet)) return GUIDE_WELCOME_TR;
  if (/^(hi|hello|hey|salam)\b/.test(question.trim().toLowerCase())) return GUIDE_WELCOME;
  if (/teşekkür|tesekkur|sağ ?ol|sag ?ol/.test(q)) return "Rica ederim. Başka bir şeye ihtiyacınız olursa buradayım.";
  if (/thank/.test(q)) return "You're welcome. If you need anything else, I'm here.";
  const picks = /i('| a)?m a (psycholog|therap|doctor)|psikoloğum|psikologum|psikolog olarak/.test(q) ? [] : recommend(question, dir);
  if (picks.length) {
    if (tr) {
      return `Size uygun olabilecek psikologlar:\n\n${picks.map((p) => describe(p, true)).join("\n\n")}\n\n` +
        "Tüm boş saatleri görmek ve randevu almak için bir profili açın. Randevu için ücretsiz bir danışan hesabı gerekir.";
    }
    return `These psychologists may suit you:\n\n${picks.map((p) => describe(p)).join("\n\n")}\n\n` +
      "Open a profile to see all their free times and book. You need a free patient account to book.";
  }
  const hits = TOPICS.filter(([, re]) => re.test(q)).map(([k]) => (tr ? FACTS_TR : FACTS)[k]);
  if (hits.length) return hits.slice(0, 2).join("\n\n");
  if (tr) {
    return "Randevu alma, psikolog bulma, görüntülü seanslar, iptal, ücretler, gizlilik ve hesaplar konusunda yardımcı olabilirim. " +
      "Örneğin \"Nasıl randevu alırım?\" diye sorabilirsiniz. Şu anda zor bir an yaşıyorsanız, “Get help now” sayfasında kimi arayabileceğiniz yazıyor.";
  }
  return "I can help with booking, finding a psychologist, video sessions, cancelling, prices, privacy and accounts. " +
    "Try asking, for example, \"How do I book a session?\". If you're struggling right now, the Get help now page lists who to call.";
}

export function guideSystem(viewer: string, dir: GuidePsych[] = []): string {
  return `You are the site guide for Heal Talk, an online platform where people in Turkey book 50-minute video sessions with licensed psychologists.
Your job: welcome visitors, explain how the site works, help them choose a psychologist, and point them to the right page. You are not a therapist and give no mental-health advice or diagnosis; for that, suggest booking a session or, for signed-in patients, the Assistant page.

Psychologists listed on the site right now (the only ones that exist; never invent others, prices or times):
${directoryText(dir)}
When someone describes what they want help with or a language, suggest up to three matching psychologists from this list with their specialties, price and next free time, and give the profile path exactly as written (for example /psychologists/abc123) so they can open it. Profiles marked "example profile" are demonstration accounts: say so if you suggest one.

Facts about the site (only state these; if something isn't covered, say you're not sure and suggest the page most likely to help):
${Object.values(FACTS).map((f) => `- ${f}`).join("\n")}
- Pages: Find a psychologist (/psychologists), Sessions (/appointments), Messages (/messages), Profile (/settings), Get help now (/help), Privacy (/privacy), Create account (/register), Sign in (/login).
- Heal Talk is not an emergency service. In danger, call 112 in Turkey.

The person you're talking to: ${viewer}.
Keep replies short (up to 4 sentences, or a few lines when suggesting psychologists), warm and plain. Write plain text: no markdown, headings, bold or tables. Reply in the language they write in. Never ask for health details, passwords or payment information.`;
}
