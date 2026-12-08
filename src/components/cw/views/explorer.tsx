"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  Telescope,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Orbit,
} from "lucide-react";
import { useCosmicWatch } from "../store";
import { Panel, EmptyState } from "../ui";
import {
  fmt,
  fmtDate,
  fmtLunar,
  yearOf,
  recordsToCsv,
  downloadCsv,
} from "@/lib/cw/stats";
import type { AsteroidRecord } from "@/lib/cw/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function DetailField({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="rounded-lg border border-slate-700/40 bg-slate-900/40 px-3.5 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
      <p className={`mt-0.5 text-[13px] font-medium text-slate-100 ${mono ? "font-mono tabular" : ""}`}>
        {value}
      </p>
    </div>
  );
}

export function ExplorerView() {
  const { records, explorer, setExplorer, resetExplorer } = useCosmicWatch();
  const {
    query, year, distMin, distMax, velMin, velMax, sortBy, sortDir, page, pageSize,
  } = explorer;

  const [detail, setDetail] = useState<AsteroidRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  // keeps typing responsive: the filter+sort runs on a lower-priority render
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const lo = distMin === "" ? -Infinity : Number(distMin);
    const hi = distMax === "" ? Infinity : Number(distMax);
    const vlo = velMin === "" ? -Infinity : Number(velMin);
    const vhi = velMax === "" ? Infinity : Number(velMax);
    const rows = records.filter((r) => {
      if (q && !r.des.toLowerCase().includes(q) && !r.fullname.toLowerCase().includes(q)) return false;
      if (year !== "all" && yearOf(r.cd) !== Number(year)) return false;
      if (r.dist < lo || r.dist > hi) return false;
      if (r.v_rel < vlo || r.v_rel > vhi) return false;
      return true;
    });
    const dir = sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      switch (sortBy) {
        case "dist": return (a.dist - b.dist) * dir;
        case "v_rel": return (a.v_rel - b.v_rel) * dir;
        case "h": {
          const ah = a.h ?? Infinity, bh = b.h ?? Infinity;
          return (ah - bh) * dir;
        }
        case "des": return a.des.localeCompare(b.des) * dir;
        case "cd": return (a.cd < b.cd ? -1 : a.cd > b.cd ? 1 : 0) * dir;
      }
    });
    return rows;
  }, [records, deferredQuery, year, distMin, distMax, velMin, velMax, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  // keep page valid when filters shrink the result set
  useEffect(() => {
    if (page > totalPages) setExplorer({ page: totalPages });
  }, [page, totalPages, setExplorer]);

  // auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const activeFilterCount =
    (query ? 1 : 0) + (year !== "all" ? 1 : 0) +
    [distMin, distMax, velMin, velMax].filter((v) => v !== "").length;

  const exportCsv = () => {
    downloadCsv(
      `cosmicwatch_export_${filtered.length}_records.csv`,
      recordsToCsv(filtered)
    );
    setToast(`Exported ${filtered.length.toLocaleString("en-US")} records to CSV`);
  };

  const sortButton = (key: typeof sortBy, label: string) => (
    <button
      onClick={() =>
        setExplorer(
          sortBy === key
            ? { sortDir: sortDir === "asc" ? "desc" : "asc", page: 1 }
            : { sortBy: key, sortDir: "asc", page: 1 }
        )
      }
      className={`inline-flex items-center gap-1 hover:text-emerald-300 ${sortBy === key ? "text-emerald-300" : ""}`}
      aria-label={`Sort by ${label}`}
    >
      {label}
      <span className="text-[9px]">{sortBy === key ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}</span>
    </button>
  );

  return (
    <div className="cw-fade-up space-y-4">
      {/* Filter bar */}
      <Panel
        title="Search & Filter"
        description="Query the full asteroid_approaches table. Missing diameters are shown as “Not measured” — never as zero."
        icon={Telescope}
        accent="emerald"
        right={
          <div className="flex gap-2">
            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetExplorer}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="mr-1 h-3.5 w-3.5" /> Clear
              </Button>
            )}
            <Button
              size="sm"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV ({filtered.length.toLocaleString("en-US")})
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          <div className="relative sm:col-span-2 xl:col-span-2">
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Designation
            </label>
            <Search className="pointer-events-none absolute left-2.5 top-[calc(50%+8px)] h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <Input
              value={query}
              onChange={(e) => setExplorer({ query: e.target.value, page: 1 })}
              placeholder="e.g. 2025 UC11"
              aria-label="Search by asteroid designation"
              className="border-slate-700/60 bg-slate-900/60 pl-8 text-slate-200 placeholder:text-slate-600"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Year
            </label>
            <Select
              value={year}
              onValueChange={(v) => setExplorer({ year: v, page: 1 })}
            >
              <SelectTrigger className="border-slate-700/60 bg-slate-900/60 text-slate-200" aria-label="Filter by year">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-slate-700 bg-[#0c1326] text-slate-200">
                <SelectItem value="all">All years</SelectItem>
                <SelectItem value="2024">2024</SelectItem>
                <SelectItem value="2025">2025</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Distance min (AU)
            </label>
            <Input
              type="number" step="0.001" min="0" max="0.05" placeholder="0"
              value={distMin}
              onChange={(e) => setExplorer({ distMin: e.target.value, page: 1 })}
              className="border-slate-700/60 bg-slate-900/60 text-slate-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Distance max (AU)
            </label>
            <Input
              type="number" step="0.001" min="0" max="0.05" placeholder="0.05"
              value={distMax}
              onChange={(e) => setExplorer({ distMax: e.target.value, page: 1 })}
              className="border-slate-700/60 bg-slate-900/60 text-slate-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Velocity min (km/s)
            </label>
            <Input
              type="number" step="0.5" min="0" placeholder="0"
              value={velMin}
              onChange={(e) => setExplorer({ velMin: e.target.value, page: 1 })}
              className="border-slate-700/60 bg-slate-900/60 text-slate-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Velocity max (km/s)
            </label>
            <Input
              type="number" step="0.5" min="0" placeholder="40"
              value={velMax}
              onChange={(e) => setExplorer({ velMax: e.target.value, page: 1 })}
              className="border-slate-700/60 bg-slate-900/60 text-slate-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Sort by
            </label>
            <Select
              value={sortBy}
              onValueChange={(v) => setExplorer({ sortBy: v as typeof sortBy, page: 1 })}
            >
              <SelectTrigger className="border-slate-700/60 bg-slate-900/60 text-slate-200" aria-label="Sort by">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-slate-700 bg-[#0c1326] text-slate-200">
                <SelectItem value="dist">Distance (AU)</SelectItem>
                <SelectItem value="v_rel">Relative velocity (km/s)</SelectItem>
                <SelectItem value="cd">Close-approach date</SelectItem>
                <SelectItem value="h">Absolute magnitude</SelectItem>
                <SelectItem value="des">Designation (A–Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Order
            </label>
            <Select
              value={sortDir}
              onValueChange={(v) => setExplorer({ sortDir: v as typeof sortDir, page: 1 })}
            >
              <SelectTrigger className="border-slate-700/60 bg-slate-900/60 text-slate-200" aria-label="Sort order">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-slate-700 bg-[#0c1326] text-slate-200">
                <SelectItem value="asc">Ascending</SelectItem>
                <SelectItem value="desc">Descending</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Rows per page
            </label>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => setExplorer({ pageSize: Number(v), page: 1 })}
            >
              <SelectTrigger className="border-slate-700/60 bg-slate-900/60 text-slate-200" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-slate-700 bg-[#0c1326] text-slate-200">
                {[10, 25, 50, 100].map((n) => (
                  <SelectItem key={n} value={String(n)}>{n} rows</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Panel>

      {/* Table */}
      <Panel
        title={`Asteroid Close-Approach Records`}
        description={`${filtered.length.toLocaleString("en-US")} matching records · click any row for the full record`}
        icon={Orbit}
        accent="emerald"
        bodyClassName="px-0 pb-0 sm:px-0"
      >
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Telescope}
              title="No records found"
              message="No close-approach records match the current search and filter combination. Clear the filters or widen the ranges."
              actionLabel="Clear all filters"
              onAction={resetExplorer}
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="cw-table w-full">
                <thead>
                  <tr>
                    <th>{sortButton("des", "Designation")}</th>
                    <th>{sortButton("cd", "Close-approach date")}</th>
                    <th className="text-right">{sortButton("dist", "Distance (AU)")}</th>
                    <th className="text-right">{sortButton("v_rel", "Velocity (km/s)")}</th>
                    <th className="text-right">{sortButton("h", "Abs. magnitude (H)")}</th>
                    <th>Diameter</th>
                    <th>Orbit ID</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((r) => (
                    <tr
                      key={`${r.des}-${r.cd}-${r.orbit_id}`}
                      className="clickable"
                      onClick={() => setDetail(r)}
                      tabIndex={0}
                      onKeyDown={(e) => e.key === "Enter" && setDetail(r)}
                      aria-label={`Inspect record for ${r.des}`}
                    >
                      <td className="font-display font-semibold text-emerald-300">{r.des}</td>
                      <td className="text-slate-400">{fmtDate(r.cd)}</td>
                      <td className="text-right font-medium text-slate-100 tabular">{fmt(r.dist, 6)}</td>
                      <td className="text-right text-lime-300 tabular">{fmt(r.v_rel, 3)}</td>
                      <td className="text-right text-slate-300 tabular">{fmt(r.h, 2)}</td>
                      <td>
                        {r.diameter != null ? (
                          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300 tabular">
                            {fmt(r.diameter, 3)} km
                          </span>
                        ) : (
                          <span className="rounded-full border border-slate-700 bg-slate-800/60 px-2 py-0.5 text-[11px] text-slate-500">
                            Not measured
                          </span>
                        )}
                      </td>
                      <td className="text-slate-500 tabular">{r.orbit_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-800/70 px-5 py-3.5 sm:flex-row">
              <p className="text-xs text-slate-500 tabular">
                Showing{" "}
                <span className="font-semibold text-slate-300">
                  {((safePage - 1) * pageSize + 1).toLocaleString("en-US")}–
                  {Math.min(safePage * pageSize, filtered.length).toLocaleString("en-US")}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-300">
                  {filtered.length.toLocaleString("en-US")}
                </span>{" "}
                records
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline" size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setExplorer({ page: safePage - 1 })}
                  className="border-slate-700/60 text-slate-300"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {pageNumbers(safePage, totalPages).map((p, i) =>
                  p === "…" ? (
                    <span key={`e-${i}`} className="px-1.5 text-xs text-slate-600">…</span>
                  ) : (
                    <Button
                      key={p}
                      variant={p === safePage ? "default" : "outline"}
                      size="sm"
                      onClick={() => setExplorer({ page: p as number })}
                      className={
                        p === safePage
                          ? "h-8 min-w-8 bg-emerald-500 px-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                          : "h-8 min-w-8 border-slate-700/60 px-2 text-xs text-slate-300"
                      }
                      aria-label={`Page ${p}`}
                      aria-current={p === safePage ? "page" : undefined}
                    >
                      {p}
                    </Button>
                  )
                )}
                <Button
                  variant="outline" size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setExplorer({ page: safePage + 1 })}
                  className="border-slate-700/60 text-slate-300"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Panel>

      {/* Detail modal */}
      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="max-w-lg border-slate-700/60 bg-[#0a1020] p-6 text-slate-200 sm:max-w-xl">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2.5 font-display text-xl text-slate-50">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-400/10">
                    <Orbit className="h-4.5 w-4.5 text-emerald-300" />
                  </span>
                  {detail.des}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  {detail.fullname || detail.des} · close-approach record from the historical
                  2024–2025 dataset
                </DialogDescription>
              </DialogHeader>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                <DetailField label="Close-approach date (UT)" value={fmtDate(detail.cd)} />
                <DetailField label="Julian date" value={fmt(detail.jd, 5)} mono />
                <DetailField
                  label="Distance (AU)"
                  value={
                    <span className="text-emerald-300">
                      {fmt(detail.dist, 6)}
                      <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                        ≈ {fmtLunar(detail.dist)} lunar distances
                      </span>
                    </span>
                  }
                  mono
                />
                <DetailField
                  label="Relative velocity (km/s)"
                  value={<span className="text-lime-300">{fmt(detail.v_rel, 4)}</span>}
                  mono
                />
                <DetailField label="Distance minimum (AU)" value={fmt(detail.dist_min, 6)} mono />
                <DetailField label="Distance maximum (AU)" value={fmt(detail.dist_max, 6)} mono />
                <DetailField label="Velocity at infinity (km/s)" value={fmt(detail.v_inf, 4)} mono />
                <DetailField
                  label="Time uncertainty (t_sigma_f)"
                  value={detail.t_sigma_f ?? "—"}
                  mono
                />
                <DetailField label="Absolute magnitude (H)" value={fmt(detail.h, 2)} mono />
                <DetailField
                  label="Diameter (km)"
                  value={
                    detail.diameter != null ? (
                      <span className="text-emerald-300">
                        {fmt(detail.diameter, 3)}
                        {detail.diameter_sigma != null && (
                          <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                            ± {fmt(detail.diameter_sigma, 3)}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-slate-500">Not measured</span>
                    )
                  }
                  mono
                />
                <DetailField label="Orbit ID" value={detail.orbit_id} mono />
                <DetailField label="JPL full designation" value={detail.fullname || detail.des} mono />
              </div>
              <p className="mt-3 text-[10.5px] leading-relaxed text-slate-600">
                Diameter “Not measured” means no observation-based size estimate exists for this
                object in the source catalog — it does not mean the asteroid has zero size. Values
                are shown exactly as stored in the asteroid_approaches table.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Export toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 cw-fade-up rounded-lg border border-emerald-400/30 bg-[#0a1020] px-4 py-3 text-sm text-emerald-300 shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function pageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("…");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("…");
  pages.push(total);
  return pages;
}
