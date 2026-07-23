/**
 * KPI tile used on the admin overview.
 */
function StatCard({ label, value, sub, icon, accent = "saffron" }) {
  const accents = {
    saffron: "from-saffron-500/15 to-saffron-500/0 text-saffron-600",
    gold:    "from-gold-400/25 to-gold-400/0 text-gold-600",
    ink:     "from-ink-900/10 to-ink-900/0 text-ink-900",
    emerald: "from-emerald-500/15 to-emerald-500/0 text-emerald-600",
  };
  return (
    <div className="relative overflow-hidden rounded-2xl border border-ink-900/5 bg-white p-6 shadow-[0_15px_40px_-30px_rgba(89,42,12,0.35)]">
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${accents[accent]}`}
      />
      <div className="relative">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
            {label}
          </p>
          {icon && <span className="text-2xl">{icon}</span>}
        </div>
        <p className="mt-3 font-heading text-3xl font-bold text-ink-900">{value}</p>
        {sub && <p className="mt-1 text-xs text-ink-500">{sub}</p>}
      </div>
    </div>
  );
}

export default StatCard;
