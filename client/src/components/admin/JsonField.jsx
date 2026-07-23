import { useEffect, useState } from "react";

/**
 * A textarea that holds a JSON value. Bubbles up a parsed value through
 * `onChange` when the text is valid; surfaces the parse error inline.
 *
 * Used for admin forms where the nested shape (itinerary, highlights,
 * placesToVisit…) is stable and small enough that JSON is a faster editor
 * than a bespoke per-field UI.
 */
function JsonField({ label, value, onChange, rows = 8, placeholder }) {
  const [text, setText] = useState(() => JSON.stringify(value ?? "", null, 2));
  const [error, setError] = useState("");

  useEffect(() => {
    setText(JSON.stringify(value ?? "", null, 2));
  }, [value]);

  const handleChange = (e) => {
    const next = e.target.value;
    setText(next);
    try {
      const parsed = next.trim() === "" ? null : JSON.parse(next);
      setError("");
      onChange(parsed);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-ink-500">
        {label}
        {error && <span className="normal-case tracking-normal text-rose-600">✕ invalid JSON</span>}
      </span>
      <textarea
        rows={rows}
        value={text}
        onChange={handleChange}
        placeholder={placeholder}
        spellCheck={false}
        className={`w-full rounded-xl border bg-cream-50 px-4 py-3 font-mono text-xs leading-relaxed outline-none transition-colors focus:bg-white ${
          error
            ? "border-rose-300 focus:border-rose-400 focus:ring-2 focus:ring-rose-200"
            : "border-ink-900/10 focus:border-saffron-400 focus:ring-2 focus:ring-saffron-200"
        }`}
      />
      {error && <p className="mt-1 text-xs text-rose-700">{error}</p>}
    </label>
  );
}

export default JsonField;
