// A small, dependency-free line chart of the last 14 check-ins (1 = very low, 5 = very good).
export function MoodChart({ entries }: { entries: { mood: number; createdAt: Date }[] }) {
  if (entries.length < 2) return <p className="text-muted">Check in on a couple of days and your pattern appears here.</p>;
  const W = 520, H = 160, P = 28;
  const x = (i: number) => P + (i * (W - 2 * P)) / (entries.length - 1);
  const y = (m: number) => H - P - ((m - 1) * (H - 2 * P)) / 4;
  const points = entries.map((e, i) => `${x(i)},${y(e.mood)}`).join(" ");
  const avg = entries.reduce((s, e) => s + e.mood, 0) / entries.length;
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", day: "numeric", month: "short" });
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Mood over your last ${entries.length} check-ins, average ${avg.toFixed(1)} out of 5`}>
        {[1, 3, 5].map((m) => (
          <g key={m}>
            <line x1={P} x2={W - P} y1={y(m)} y2={y(m)} stroke="#cfdad5" strokeDasharray={m === 3 ? "4 4" : undefined} />
            <text x={4} y={y(m) + 4} fontSize="11" fill="#52675f">{["", "low", "", "okay", "", "good"][m]}</text>
          </g>
        ))}
        <polyline points={points} fill="none" stroke="#7d6bd6" strokeWidth="2.5" strokeLinejoin="round" />
        {entries.map((e, i) => <circle key={i} cx={x(i)} cy={y(e.mood)} r="3.5" fill="#7d6bd6"><title>{`${fmt.format(e.createdAt)}: ${e.mood}/5`}</title></circle>)}
      </svg>
      <figcaption className="text-sm text-muted">Average {avg.toFixed(1)} out of 5 over your last {entries.length} check-ins.</figcaption>
    </figure>
  );
}
