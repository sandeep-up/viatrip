/**
 * Generic responsive table used by every admin list view.
 *
 * `columns` is an array of { key, header, render?, className? }.
 * Rows fall back to `row[col.key]` if no render fn is supplied.
 * Empty and loading states are handled here so pages don't repeat them.
 */
function DataTable({ columns, rows, loading, empty = "Nothing to show yet." }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-900/10 bg-white shadow-[0_15px_40px_-30px_rgba(89,42,12,0.35)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-ink-900/10 bg-cream-50 text-[10px] uppercase tracking-widest text-ink-500">
              {columns.map((c) => (
                <th key={c.key} className={`px-5 py-3 font-semibold ${c.className || ""}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-10 text-center text-ink-500">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-5 py-14 text-center text-ink-500">
                  {empty}
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((row, i) => (
                <tr
                  key={row._id || row.id || i}
                  className="border-b border-ink-900/5 last:border-b-0 hover:bg-cream-50/60"
                >
                  {columns.map((c) => (
                    <td key={c.key} className={`px-5 py-4 align-top ${c.className || ""}`}>
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default DataTable;
