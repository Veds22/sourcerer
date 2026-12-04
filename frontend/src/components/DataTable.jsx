import {
  ArrowUpRight,
  Check,
  Circle,
  Search,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";

const columnLabels = {
  applied_date: "Applied",
  application_id: "Application",
  completed: "Status",
  created_at: "Added",
  deadline: "Deadline",
  description: "Task",
  last_update_date: "Updated",
  reading_item_id: "Reading item",
  raw_content_ref: "Content ref",
  saved_at: "Saved",
  summary: "Summary",
  type: "Type",
};

function formatColumn(column) {
  return (
    columnLabels[column] ??
    column.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

function formatDate(value) {
  if (!value) return "—";
  const normalized = value.replace(" ", "T");
  const date = new Date(normalized.length > 10 ? normalized : `${normalized}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: value.length > 10 ? undefined : "numeric",
  }).format(date);
}

function CellValue({ column, value }) {
  if (value === null || value === undefined || value === "") {
    return <span className="text-slate-600">—</span>;
  }
  if (column === "completed") {
    return value ? (
      <span className="status-pill status-complete">
        <Check size={11} /> Done
      </span>
    ) : (
      <span className="status-pill status-open">
        <Circle size={9} /> To do
      </span>
    );
  }
  if (column === "status") {
    const status = String(value).toLowerCase().replaceAll("_", " ");
    return <span className={`status-pill status-${status.replaceAll(" ", "-")}`}>{status}</span>;
  }
  if (
    column.endsWith("_date") ||
    column === "deadline" ||
    column === "saved_at" ||
    column === "created_at"
  ) {
    return <span className="whitespace-nowrap">{formatDate(String(value))}</span>;
  }
  if (column === "url" && /^https?:\/\//i.test(String(value))) {
    return (
      <a
        className="inline-flex max-w-[240px] items-center gap-1.5 truncate text-lime-200 hover:text-lime-100"
        href={value}
        target="_blank"
        rel="noreferrer"
        title={value}
      >
        {String(value).replace(/^https?:\/\//, "")}
        <ArrowUpRight size={12} className="shrink-0" />
      </a>
    );
  }
  if (column === "notes" || column === "summary" || column === "description") {
    return (
      <span className="block min-w-[160px] max-w-[360px] whitespace-pre-wrap leading-relaxed text-slate-300">
        {String(value)}
      </span>
    );
  }
  return <span className="whitespace-nowrap">{String(value)}</span>;
}

export default function DataTable({
  table,
  loading,
  error,
  offset,
  onPageChange,
  onRefresh,
}) {
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return table?.rows ?? [];
    return (table?.rows ?? []).filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? "").toLowerCase().includes(normalized),
      ),
    );
  }, [query, table]);

  if (loading && !table) {
    return (
      <div className="table-loading" role="status">
        <span className="loading-orbit"><Sparkles size={17} /></span>
        <span>Gathering your records…</span>
      </div>
    );
  }

  if (error && !table) {
    return (
      <div className="empty-panel mx-auto max-w-xl">
        <div className="empty-icon"><Circle size={20} /></div>
        <h2>Couldn’t load this table</h2>
        <p>{error}</p>
        <button type="button" className="primary-button mt-5" onClick={onRefresh}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <section className="table-card animate-enter">
      <div className="flex flex-col gap-4 border-b border-white/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div>
          <div className="section-kicker">Your records</div>
          <p className="mt-1 text-xs text-slate-500">
            {table?.total ?? 0} total · {rows.length} shown on this page
          </p>
        </div>
        <label className="search-field">
          <Search size={15} className="shrink-0 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter this page…"
            aria-label="Filter table rows"
          />
          <span className="hidden text-[10px] text-slate-600 sm:inline">FILTER</span>
        </label>
      </div>

      {error && (
        <div className="border-b border-rose-400/20 bg-rose-400/[0.06] px-5 py-3 text-xs text-rose-200">
          Refresh failed: {error}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="px-5 py-16 text-center">
          <div className="empty-icon mx-auto"><Search size={18} /></div>
          <h3 className="mt-4 text-sm font-medium text-slate-200">
            {query ? "No matches found" : "A fresh page"}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            {query
              ? "Try another search, or clear the filter."
              : "Ask Sourcerer to add your first record and it’ll show up here."}
          </p>
        </div>
      ) : (
        <div className="data-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th scope="col" key={column}>
                    {formatColumn(column)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id ?? index}>
                  {table.columns.map((column) => (
                    <td key={column}>
                      <CellValue column={column} value={row[column]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {loading && table && (
        <div className="border-t border-white/[0.07] px-5 py-2 text-[11px] text-slate-500">
          Refreshing…
        </div>
      )}
      {table?.total > 50 && (
        <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-3 sm:px-5">
          <span className="text-[11px] text-slate-500">
            Rows {offset + 1}–{Math.min(offset + table.rows.length, table.total)} of {table.total}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              className="table-page-button"
              disabled={offset === 0 || loading}
              onClick={() => onPageChange(Math.max(0, offset - 50))}
            >
              Previous
            </button>
            <button
              type="button"
              className="table-page-button"
              disabled={offset + 50 >= table.total || loading}
              onClick={() => onPageChange(offset + 50)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
