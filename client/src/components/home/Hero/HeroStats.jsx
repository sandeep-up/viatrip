import { motion } from "framer-motion";

function HeroStats({ stats }) {
  return (
    <motion.ul
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto grid w-full max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6"
    >
      {stats.map((s) => (
        <li
          key={s.label}
          className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-center backdrop-blur-md sm:px-5 sm:py-5"
        >
          <p className="font-heading text-2xl font-bold text-saffron-300 sm:text-3xl md:text-4xl">
            {s.value}
          </p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-cream-100/80 sm:text-xs">
            {s.label}
          </p>
        </li>
      ))}
    </motion.ul>
  );
}

export default HeroStats;
