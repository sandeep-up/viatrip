import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  HiOutlineLocationMarker,
  HiOutlineCalendar,
  HiOutlineClock,
  HiSearch,
} from "react-icons/hi";

/**
 * Floating search card sitting inside the hero.
 * Responsive grid: 1 col on mobile → 2 col on small tablets → 4 col on md+.
 * Search button spans the full width on mobile so it never looks squashed.
 */
function HeroSearch({ options }) {
  const navigate = useNavigate();
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [duration, setDuration] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (destination) params.set("destination", destination);
    if (date) params.set("date", date);
    if (duration) params.set("duration", duration);
    navigate(`/packages?${params.toString()}`);
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto w-full max-w-4xl rounded-2xl border border-white/15 bg-white/10 p-3 shadow-[0_25px_60px_-20px_rgba(0,0,0,0.5)] backdrop-blur-xl"
    >
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-[1fr_1fr_1fr_auto]">
        <Field icon={<HiOutlineLocationMarker className="h-5 w-5" />} label="Destination">
          <select
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="w-full bg-transparent text-sm font-medium text-white outline-none [&>option]:text-ink-900"
          >
            <option value="">Any sacred city</option>
            {options.destinations.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>

        <Field icon={<HiOutlineCalendar className="h-5 w-5" />} label="Travel date">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-transparent text-sm font-medium text-white outline-none [color-scheme:dark]"
          />
        </Field>

        <Field icon={<HiOutlineClock className="h-5 w-5" />} label="Duration">
          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="w-full bg-transparent text-sm font-medium text-white outline-none [&>option]:text-ink-900"
          >
            <option value="">Any length</option>
            {options.durations.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>

        <button
          type="submit"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-saffron-500 px-6 text-sm font-semibold text-white shadow-[0_15px_35px_-10px_rgba(231,120,23,0.7)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 sm:col-span-2 md:col-span-1 md:h-auto md:px-8"
        >
          <HiSearch className="h-5 w-5" />
          Search
        </button>
      </div>
    </motion.form>
  );
}

function Field({ icon, label, children }) {
  return (
    <label className="flex min-w-0 items-center gap-3 rounded-xl bg-white/5 px-4 py-2.5 ring-1 ring-white/10 transition-colors focus-within:ring-2 focus-within:ring-saffron-300">
      <span className="text-saffron-300">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cream-100/70">
          {label}
        </span>
        {children}
      </span>
    </label>
  );
}

export default HeroSearch;
