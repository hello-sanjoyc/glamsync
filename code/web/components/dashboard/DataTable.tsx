"use client";
import { useState, useMemo } from "react";
import type { ReactNode } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export type Column<T> = {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number | null | undefined;
};

type SortDir = "asc" | "desc";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export function DataTable<T>({
  columns,
  rows,
  getKey,
}: {
  columns: Column<T>[];
  rows: T[];
  getKey: (row: T) => string;
}) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(0);

  function handleSort(col: Column<T>) {
    if (!col.sortValue) return;
    if (sortKey === col.key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(col.key);
      setSortDir("asc");
    }
    setPage(0);
  }

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return rows;
    return [...rows].sort((a, b) => {
      const av = col.sortValue!(a) ?? "";
      const bv = col.sortValue!(b) ?? "";
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rows, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  const from = sorted.length === 0 ? 0 : safePage * pageSize + 1;
  const to = Math.min(safePage * pageSize + pageSize, sorted.length);

  function goTo(p: number) {
    setPage(Math.max(0, Math.min(p, totalPages - 1)));
  }

  return (
    <div className="rounded-2xl border border-[#eee4e6] bg-white">
      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="table-wrap">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#fffbfc] text-[11px] font-bold uppercase tracking-[.1em] text-plumSoft">
                <tr>
                  {columns.map((col) => {
                    const sortable = !!col.sortValue;
                    const active = sortKey === col.key;
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        className={`whitespace-nowrap px-5 py-4 ${sortable ? "cursor-pointer select-none hover:text-charcoal" : ""}`}
                        onClick={() => sortable && handleSort(col)}
                      >
                        <span className="inline-flex items-center gap-1">
                          {col.label}
                          {sortable && (
                            <span className={`transition-colors ${active ? "text-rosePrimary" : "text-plumSoft/50"}`}>
                              {active ? (
                                sortDir === "asc" ? <ChevronUp size={13} /> : <ChevronDown size={13} />
                              ) : (
                                <ChevronsUpDown size={13} />
                              )}
                            </span>
                          )}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => (
                  <tr key={getKey(row)} className="border-t border-[#f3eaed] hover:bg-[#fffafb]">
                    {columns.map((col) => (
                      <td key={col.key} className="whitespace-nowrap px-5 py-4 text-charcoal">
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f1e8eb] px-5 py-3 text-sm text-plumSoft">
            {/* Rows per page */}
            <div className="flex items-center gap-2">
              <span className="text-xs">Rows per page</span>
              <select
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}
                className="rounded-lg border border-[#eee4e6] bg-white px-2 py-1 text-xs text-charcoal focus:outline-none focus:ring-2 focus:ring-rosePrimary/20"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>

            {/* Count + nav */}
            <div className="flex items-center gap-3">
              <span className="text-xs">
                {from}–{to} of {sorted.length}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => goTo(0)}
                  disabled={safePage === 0}
                  className="rounded-lg border border-[#eee4e6] p-1.5 hover:bg-[#f5edf0] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  aria-label="First page"
                >
                  <ChevronLeft size={13} className="inline" />
                  <ChevronLeft size={13} className="inline -ml-2" />
                </button>
                <button
                  onClick={() => goTo(safePage - 1)}
                  disabled={safePage === 0}
                  className="rounded-lg border border-[#eee4e6] p-1.5 hover:bg-[#f5edf0] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={13} />
                </button>

                {/* Page number pills */}
                {Array.from({ length: totalPages }, (_, i) => i)
                  .filter((i) => Math.abs(i - safePage) <= 2)
                  .map((i) => (
                    <button
                      key={i}
                      onClick={() => goTo(i)}
                      className={`min-w-[30px] rounded-lg border px-2 py-1 text-xs transition-colors ${
                        i === safePage
                          ? "border-rosePrimary bg-rosePrimary text-white"
                          : "border-[#eee4e6] hover:bg-[#f5edf0] text-charcoal"
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}

                <button
                  onClick={() => goTo(safePage + 1)}
                  disabled={safePage >= totalPages - 1}
                  className="rounded-lg border border-[#eee4e6] p-1.5 hover:bg-[#f5edf0] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  aria-label="Next page"
                >
                  <ChevronRight size={13} />
                </button>
                <button
                  onClick={() => goTo(totalPages - 1)}
                  disabled={safePage >= totalPages - 1}
                  className="rounded-lg border border-[#eee4e6] p-1.5 hover:bg-[#f5edf0] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  aria-label="Last page"
                >
                  <ChevronRight size={13} className="inline" />
                  <ChevronRight size={13} className="inline -ml-2" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
