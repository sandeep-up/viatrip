import { HiStar } from "react-icons/hi";

/**
 * Star rating — read-only by default, interactive when `onChange` is given.
 *
 * The interactive form renders real radio-style buttons rather than divs so it
 * stays keyboard-reachable and screen readers announce the value.
 */
function StarRating({ value = 0, onChange, size = "md" }) {
  const dims = { sm: "h-3.5 w-3.5", md: "h-5 w-5", lg: "h-7 w-7" }[size] || "h-5 w-5";
  const interactive = typeof onChange === "function";

  return (
    <div className="flex items-center gap-0.5" role={interactive ? "radiogroup" : undefined}>
      {[1, 2, 3, 4, 5].map((n) =>
        interactive ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => onChange(n)}
            className="transition-transform hover:scale-110"
          >
            <HiStar className={`${dims} ${n <= value ? "text-saffron-500" : "text-cream-300"}`} />
          </button>
        ) : (
          <HiStar
            key={n}
            className={`${dims} ${n <= value ? "text-saffron-500" : "text-cream-300"}`}
          />
        )
      )}
    </div>
  );
}

export default StarRating;
