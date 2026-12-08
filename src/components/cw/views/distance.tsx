"use client";

import { useMemo, useState } from "react";
import { Ruler, Search, Moon, SlidersHorizontal } from "lucide-react";
import { useCosmicWatch } from "../store";
import { Panel, StatTile, EmptyState } from "../ui";
import { HistogramChart, TopNBars } from "../charts";
import {
  mean,
  median,
  stdDev,
  histogram,
  fmt,
  fmtAU,
  fmtDate,
  fmtLunar,
  yearOf,
} from "@/lib/cw/stats";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function DistanceView() {
  const { records } = useCosmicWatch();
  const [year, setYear] = useState<string>("all");
  const [minDist, setMinDist] = useState("");
  const [maxDist, setMaxDist] = useState("");
  const [tableQuery, setTableQuery] = useState("");

  const filtered = useMemo(() => {
    const lo = minDist === "" ? 0 : Number(minDist);
    const hi = maxDist === "" ? Infinity : Number(maxDist);
    return records.filter((r) => {
      if (year !== "all" && yearOf(r.cd) !== Number(year)) return false;
      if (Number.isFinite(lo) && r.dist < lo) return false;
      if (Number.isFinite(hi) && r.dist > hi) return false;
      return true;
    });
  }, [records, year, minDist, maxDist]);

  const stats = useMemo(() => {
    const dists = filtered.map((r) => r.dist);
    const sorted = [...dists].sort((a, b) => a - b);
    const byYear = new Map<number, number[]>();
    for (const r of filtered) {
      const y = yearOf(r.cd);
      if (!byYear.has(y)) byYear.set(y, []);
      byYear.get(y)!.push(r.dist);
    }
    return {
      n: filtered.length,
      mean: mean(dists),
      median: median(sorted),
      min: sorted[0] ?? NaN,
      max: sorted[sorted.length - 1] ?? NaN,
      std: stdDev(dists),
      bins: histogram(dists, 40),
      yearly: [...byYear.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([y, ds]) => ({
          year: y,
          mean: mean(ds),
          median: median([...ds].sort((a, b) => a - b)),
          n: ds.length,
        })),
    };
  }, [filtered]);

  const top10 = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    return [...filtered]
      .sort((a, b) => a.dist - b.dist)
      .filter((r) => !q || r.des.toLowerCase().includes(q) || r.fullname.toLowerCase().includes(q))
      .slice(0, 10);
  }, [filtered, tableQuery]);

  return (
    <div className="cw-fade-up space-y-4">
      {/* Filters */}
      <Panel
        title="Filter Records"
        description="Narrow the analysis window. All distances in astronomical units (AU)."
        icon={SlidersHorizontal}
        accent="emerald"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Year
            </label>
            <Select value={year} onValueChange={setYear}>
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
              Minimum distance (AU)
            </label>
            <Input
              type="number"
              step="0.001"
              min="0"
              max="0.05"
              placeholder="e.g. 0.000"
              value={minDist}
              onChange={(e) => setMinDist(e.target.value)}
              className="border-slate-700/60 bg-slate-900/60 text-slate-200"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Maximum distance (AU)
            </label>
            <Input
              type="number"
              step="0.001"
              min="0"
              max="0.05"
              placeholder="e.g. 0.05"
              value={maxDist}
              onChange={(e) => setMaxDist(e.target.value)}
              className="border-slate-700/60 bg-slate-900/60 text-slate-200"
            />
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          <span className="font-semibold text-emerald-300 tabular">{stats.n.toLocaleString("en-US")}</span>{" "}
          of {records.length.toLocaleString("en-US")} records match the current filters.
        </p>
      </Panel>

      {stats.n === 0 ? (
        <EmptyState
          icon={Ruler}
          title="No records match these filters"
          message="Try widening the distance range or selecting a different year."
          actionLabel="Reset filters"
          onAction={() => {
            setYear("all");
            setMinDist("");
            setMaxDist("");
          }}
        />
      ) : (
        <>
          {/* Statistics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <StatTile label="Records" value={stats.n.toLocaleString("en-US")} sub="in current filter" accent="emerald" />
            <StatTile label="Mean distance" value={fmt(stats.mean, 6)} sub="AU" accent="emerald" />
            <StatTile label="Median distance" value={fmt(stats.median, 6)} sub="AU" accent="emerald" />
            <StatTile label="Minimum" value={fmt(stats.min, 6)} sub={`AU ≈ ${fmtLunar(stats.min)} LD`} accent="emerald" />
            <StatTile label="Maximum" value={fmt(stats.max, 6)} sub={`AU ≈ ${fmtLunar(stats.max)} LD`} accent="emerald" />
            <StatTile label="Std. deviation" value={fmt(stats.std, 5)} sub="AU" accent="amber" />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {/* Histogram */}
            <Panel
              title="Distance Distribution"
              description="Histogram of close-approach distances for the filtered records. The CAD API query window is 0–0.05 AU."
              icon={Ruler}
              accent="emerald"
            >
              <HistogramChart bins={stats.bins} accent="emerald" xLabel="Distance (AU)" height={300} />
            </Panel>

            {/* Yearly comparison */}
            <Panel
              title="Distance Comparison by Year"
              description="Mean and median close-approach distance per calendar year in the filtered set."
              icon={Moon}
              accent="emerald"
            >
              <div className="space-y-4 pt-2">
                <TopNBars
                  data={stats.yearly.map((y) => ({
                    label: `Mean ${y.year}`,
                    value: y.mean,
                    sub: `${y.n.toLocaleString("en-US")} records`,
                  }))}
                  unit="AU"
                  accent="emerald"
                  formatter={(v) => fmt(v, 6)}
                />
                <TopNBars
                  data={stats.yearly.map((y) => ({
                    label: `Median ${y.year}`,
                    value: y.median,
                  }))}
                  unit="AU"
                  accent="emerald"
                  formatter={(v) => fmt(v, 6)}
                />
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Mean and median sit close together, indicating a fairly symmetric spread of
                  encounter distances inside the 0.05 AU query window with no strong year-to-year
                  shift.
                </p>
              </div>
            </Panel>
          </div>

          {/* Top 10 table */}
          <Panel
            title="Top 10 Closest Approaches"
            description="The ten nearest recorded encounters in the filtered set. Type to search by designation."
            icon={Ruler}
            accent="emerald"
            right={
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <Input
                  value={tableQuery}
                  onChange={(e) => setTableQuery(e.target.value)}
                  placeholder="Filter by designation…"
                  aria-label="Search closest approaches table"
                  className="h-8.5 w-44 border-slate-700/60 bg-slate-900/60 pl-8 text-xs text-slate-200 placeholder:text-slate-600 md:w-56"
                />
              </div>
            }
            bodyClassName="px-0 pb-0 sm:px-0"
          >
            <div className="overflow-x-auto">
              <table className="cw-table w-full">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Designation</th>
                    <th>Close-approach date</th>
                    <th className="text-right">Distance (AU)</th>
                    <th className="text-right">Lunar dist.</th>
                    <th className="text-right">Velocity (km/s)</th>
                    <th>Orbit ID</th>
                  </tr>
                </thead>
                <tbody>
                  {top10.map((r, i) => (
                    <tr key={`${r.des}-${r.cd}`}>
                      <td className="text-slate-500 tabular">{i + 1}</td>
                      <td className="font-display font-semibold text-emerald-300">{r.des}</td>
                      <td className="text-slate-400">{fmtDate(r.cd)}</td>
                      <td className="text-right font-medium text-slate-100 tabular">{fmt(r.dist, 6)}</td>
                      <td className="text-right text-slate-400 tabular">{fmtLunar(r.dist)}</td>
                      <td className="text-right text-lime-300 tabular">{fmt(r.v_rel, 3)}</td>
                      <td className="text-slate-500 tabular">{r.orbit_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {top10.length === 0 && (
                <p className="px-6 py-8 text-center text-sm text-slate-500">
                  No designation matches “{tableQuery}” in the filtered set.
                </p>
              )}
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
