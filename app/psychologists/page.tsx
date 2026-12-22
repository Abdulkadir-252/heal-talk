import { PsychCard } from "@/components/PsychCard.tsx";
import { prisma } from "@/lib/db.ts";
import { listPsychologists } from "@/lib/queries.ts";

export const metadata = { title: "Find a psychologist" };
export const dynamic = "force-dynamic";

export default async function PsychologistsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const filter = { q: sp.q?.trim() || undefined, specialty: sp.specialty || undefined, language: sp.language || undefined };
  const [psychs, all] = await Promise.all([
    listPsychologists(filter),
    prisma.psychologistProfile.findMany({ where: { verification: "APPROVED" }, select: { specialties: true, languages: true } }),
  ]);
  const specialties = [...new Set(all.flatMap((a) => a.specialties))].sort();
  const languages = [...new Set(all.flatMap((a) => a.languages))].sort();

  return (
    <div>
      <h1 className="mb-1 text-3xl font-bold">Find a psychologist</h1>
      <p className="mb-6 text-muted">Every psychologist's licence is checked by our team before their profile appears here.</p>
      <form className="mb-6 grid gap-3 rounded-xl bg-mist p-4 sm:grid-cols-4" role="search">
        <div><label className="label" htmlFor="q">Name</label><input className="field" id="q" name="q" defaultValue={filter.q} placeholder="Any" /></div>
        <div>
          <label className="label" htmlFor="specialty">Help with</label>
          <select className="field" id="specialty" name="specialty" defaultValue={filter.specialty ?? ""}>
            <option value="">Anything</option>{specialties.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="language">Language</label>
          <select className="field" id="language" name="language" defaultValue={filter.language ?? ""}>
            <option value="">Any</option>{languages.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div className="flex items-end gap-2"><button className="btn flex-1">Show results</button><a className="btn-quiet" href="/psychologists">Clear</a></div>
      </form>
      <p className="mb-3 text-sm text-muted" aria-live="polite">{psychs.length} {psychs.length === 1 ? "psychologist" : "psychologists"}</p>
      {psychs.length ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{psychs.map((p) => <PsychCard key={p.userId} p={p} />)}</div>
      ) : (
        <p className="panel">Nobody matches all of those filters. Try removing one.</p>
      )}
    </div>
  );
}
