import Link from "next/link";

export type PsychSummary = {
  userId: string; name: string; title: string; bio: string; specialties: string[]; languages: string[];
  sessionPrice: number; yearsExperience: number; isDemo: boolean; nextSlot?: string | null;
};

export function initials(name: string) {
  return name.replace(/^Dr\.\s*/, "").split(/\s+/).map((p) => p[0]).slice(0, 2).join("");
}

export function Avatar({ name, size = 56 }: { name: string; size?: number }) {
  return (
    <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center rounded-full bg-lilac-soft font-bold text-lilac" style={{ width: size, height: size, fontSize: size / 2.6 }}>
      {initials(name)}
    </span>
  );
}

export function PsychCard({ p }: { p: PsychSummary }) {
  return (
    <article className="panel flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Avatar name={p.name} />
        <div>
          <h3 className="text-lg font-bold"><Link className="hover:underline" href={`/psychologists/${p.userId}`}>{p.name}</Link></h3>
          <p className="text-sm text-muted">{p.title}, {p.yearsExperience} years</p>
        </div>
      </div>
      <p className="line-clamp-3 text-[0.95rem]">{p.bio}</p>
      <div className="flex flex-wrap gap-1.5">{p.specialties.map((s) => <span key={s} className="chip">{s}</span>)}</div>
      <p className="text-sm text-muted">Speaks {p.languages.join(", ")}</p>
      <div className="mt-auto flex items-center justify-between border-t border-line pt-3">
        <span><b>{p.sessionPrice.toLocaleString("tr-TR")} ₺</b> <span className="text-sm text-muted">per 50 min</span></span>
        <Link className="btn" href={`/psychologists/${p.userId}`}>See times</Link>
      </div>
      {p.isDemo && <p className="text-xs text-muted">Fictional demo profile</p>}
    </article>
  );
}
