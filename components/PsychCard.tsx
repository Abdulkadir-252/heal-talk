import Link from "next/link";

export type PsychSummary = {
  userId: string; name: string; title: string; bio: string; specialties: string[]; languages: string[];
  sessionPrice: number; yearsExperience: number; isDemo: boolean; nextSlot?: string | null; photo?: string | null;
};

export function initials(name: string) {
  return name.replace(/^Dr\.\s*/, "").split(/\s+/).map((p) => p[0]).slice(0, 2).join("");
}

// Soft, calm backgrounds for monogram portraits, picked from the name so each person keeps theirs.
const TONES = [
  ["#dfe9e4", "#24574c"], ["#ece8fb", "#5b4bb5"], ["#fbeee3", "#8a4b23"], ["#e3ecf4", "#2f5677"], ["#f1ece0", "#6b5a26"],
];
function tone(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

export function Avatar({ name, size = 56, src }: { name: string; size?: number; src?: string | null }) {
  if (src) {
    // The name is always shown next to the photo, so the image itself is decorative.
    return <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" className="shrink-0 rounded-full object-cover ring-1 ring-line" style={{ width: size, height: size }} />;
  }
  const [bg, fg] = tone(name);
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold"
      style={{ width: size, height: size, fontSize: size / 2.7, background: bg, color: fg, fontFamily: "var(--font-display)" }}
    >
      {initials(name)}
    </span>
  );
}

export function DemoBadge() {
  return <span className="rounded-full border border-dashed border-muted/40 px-2 py-0.5 text-xs text-muted">Example profile</span>;
}

export function PsychCard({ p }: { p: PsychSummary }) {
  return (
    <article className="group relative flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 transition-shadow hover:shadow-[0_10px_30px_-18px_rgba(20,48,42,0.45)] sm:p-6">
      <div className="flex items-start gap-4">
        <Avatar name={p.name} size={64} src={p.photo} />
        <div className="min-w-0">
          <h3 className="text-xl font-bold">
            <Link className="after:absolute after:inset-0" href={`/psychologists/${p.userId}`}>{p.name}</Link>
          </h3>
          <p className="text-[0.95rem] text-muted">{p.title}, {p.yearsExperience} years</p>
          {p.isDemo && <div className="mt-1.5"><DemoBadge /></div>}
        </div>
      </div>
      <p className="line-clamp-3 text-[0.97rem] text-ink/85">{p.bio}</p>
      <div className="flex flex-wrap gap-1.5">{p.specialties.map((s) => <span key={s} className="chip">{s}</span>)}</div>
      <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
        <div>
          <p className="text-sm text-muted">{"Speaks " + p.languages.join(", ")}</p>
          <p><b className="text-lg">{p.sessionPrice.toLocaleString("tr-TR")} ₺</b> <span className="text-sm text-muted">per 50 min</span></p>
        </div>
        <Link className="btn relative z-10" href={`/psychologists/${p.userId}`}>See times</Link>
      </div>
    </article>
  );
}
