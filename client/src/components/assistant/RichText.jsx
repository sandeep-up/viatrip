/**
 * Renders the assistant's plain-text reply as React elements — paragraphs,
 * "- " bullet lists and **bold** — without ever interpreting HTML. Nothing
 * here uses dangerouslySetInnerHTML, so model output cannot inject markup.
 */
function inline(text, keyPrefix) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={`${keyPrefix}-${i}`} className="font-semibold text-ink-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    )
  );
}

function RichText({ text }) {
  const blocks = [];
  let list = null;

  String(text || "")
    .split("\n")
    .forEach((raw, idx) => {
      const line = raw.trimEnd();
      const bullet = line.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);
      if (bullet) {
        if (!list) {
          list = [];
          blocks.push({ type: "list", items: list, key: `l${idx}` });
        }
        list.push({ text: bullet[1], key: `i${idx}` });
        return;
      }
      list = null;
      if (line.trim()) blocks.push({ type: "p", text: line, key: `p${idx}` });
    });

  return (
    <div className="space-y-2">
      {blocks.map((b) =>
        b.type === "list" ? (
          <ul key={b.key} className="space-y-1 pl-1">
            {b.items.map((it) => (
              <li key={it.key} className="flex gap-2">
                <span className="mt-[0.55em] h-1.5 w-1.5 flex-none rounded-full bg-saffron-400" aria-hidden />
                <span>{inline(it.text, it.key)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={b.key}>{inline(b.text, b.key)}</p>
        )
      )}
    </div>
  );
}

export default RichText;
