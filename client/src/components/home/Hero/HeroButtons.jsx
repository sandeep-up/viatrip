import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { HiArrowRight } from "react-icons/hi";

function HeroButtons({ primary, secondary }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4"
    >
      <Link
        to={primary.href}
        className="group inline-flex items-center justify-center gap-2 rounded-full bg-saffron-500 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_20px_45px_-15px_rgba(231,120,23,0.7)] transition-all hover:-translate-y-0.5 hover:bg-saffron-600 sm:text-base"
      >
        {primary.label}
        <HiArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 sm:h-5 sm:w-5" />
      </Link>

      <Link
        to={secondary.href}
        className="inline-flex items-center justify-center rounded-full border border-white/40 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:border-white/70 hover:bg-white/10 sm:text-base"
      >
        {secondary.label}
      </Link>
    </motion.div>
  );
}

export default HeroButtons;
