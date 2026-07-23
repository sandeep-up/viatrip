import { HiCheck } from "react-icons/hi";

/**
 * Visual progress indicator across the booking wizard.
 * The current step is highlighted; completed steps get a check icon.
 */
function Stepper({ steps, current }) {
  return (
    <ol className="flex items-center justify-between gap-2 sm:gap-4">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s.key} className="flex flex-1 items-center gap-2 sm:gap-3">
            <div
              className={`flex h-9 w-9 flex-none items-center justify-center rounded-full font-heading text-xs font-bold transition-all sm:h-11 sm:w-11 sm:text-sm ${
                done
                  ? "bg-saffron-500 text-white"
                  : active
                  ? "bg-white text-saffron-600 ring-2 ring-saffron-500"
                  : "bg-cream-100 text-ink-500"
              }`}
            >
              {done ? <HiCheck className="h-5 w-5" /> : i + 1}
            </div>
            <span
              className={`hidden text-xs font-semibold uppercase tracking-widest sm:inline ${
                active ? "text-ink-900" : done ? "text-saffron-600" : "text-ink-500"
              }`}
            >
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <span
                aria-hidden
                className={`hidden h-px flex-1 sm:block ${done ? "bg-saffron-500" : "bg-cream-200"}`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default Stepper;
