"use client";

import { useMemo } from "react";
import { Gauge, TrendingUp, AlertTriangle, Zap } from "lucide-react";
import { useCosmicWatch } from "../store";
import { Panel, StatTile } from "../ui";
import { HistogramChart, BoxPlotChart, TopNBars } from "../charts";
import {
  mean,
  median,
  stdDev,
  histogram,
  boxStats,
  fmt,
  fmtDate,
  yearOf,
} from "@/lib/cw/stats";

export function VelocityView() {
  const { records } = useCosmicWatch();

  const stats = useMemo(() => {
    const vels = records.map((r) => r.v_rel);
    const sorted = [...vels].sort((a, b) => a - b);
    const overall = boxStats("All (2024–25)", vels);
    const v2024 = boxStats("2024", records.filter((r) => yearOf(r.cd) === 2024).map((r) => r.v_rel));
    const v2025 = boxStats("2025", records.filter((r) => yearOf(r.cd) === 2025).map((r) => r.v_rel));

    const byYear = new Map<number, number[]>();
    for (const r of records) {
      const y = yearOf(r.cd);
      if (!byYear.has(y)) byYear.set(y, []);
      byYear.get(y)!.push(r.v_rel);
    }

    return {
      n: vels.length,
      mean: mean(vels),
      median: median(sorted),
      min: sorted[0],
      max: sorted[sorted.length - 1],
      std: stdDev(vels),
      bins: histogram(vels, 40),
      boxes: [overall, v2024, v2025],
      q1: overall.q1,
      q3: overall.q3,
      iqr: overall.q3 - overall.q1,
      outlierCount: overall.outliers.length,
      outlierLowBound: overall.q1 - 1.5 * (overall.q3 - overall.q1),
      outlierHighBound: overall.q3 + 1.5 * (overall.q3 - overall.q1),
      yearly: [...byYear.entries()].sort((a, b) => a[0] - b[0]).map(([y, vs]) => ({ year: y, mean: mean(vs), median: median([...vs].sort((a, b) => a - b)) })),
      fastest: [...records].sort((a, b) => b.v_rel - a.v_rel).slice(0, 10),
    };
  }, [records]);

  return (
    <div className="cw-fade-up space-y-4">
      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Mean velocity" value={fmt(stats.mean, 3)} sub="km/s" accent="emerald" />
        <StatTile label="Median velocity" value={fmt(stats.median, 3)} sub="km/s" accent="emerald" />
        <StatTile label="Maximum" value={fmt(stats.max, 3)} sub="km/s — 2024 WS1" accent="rose" />
        <StatTile label="Minimum" value={fmt(stats.min, 3)} sub="km/s" accent="emerald" />
        <StatTile label="Std. deviation" value={fmt(stats.std, 3)} sub="km/s" accent="emerald" />
        <StatTile label="IQR" value={fmt(stats.iqr, 3)} sub={`Q1 ${fmt(stats.q1, 2)} · Q3 ${fmt(stats.q3, 2)}`} accent="amber" />
      </div>

      {/* Distribution + yearly comparison */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel
          title="Relative Velocity Distribution"
          description={`Distribution of all ${stats.n.toLocaleString("en-US")} relative-velocity measurements (km/s).`}
          icon={Gauge}
          accent="emerald"
        >
          <HistogramChart bins={stats.bins} accent="emerald" xLabel="Velocity (km/s)" height={300} />
        </Panel>
        <Panel
          title="Yearly Average Velocity Comparison"
          description="Mean and median relative velocity per calendar year."
          icon={TrendingUp}
          accent="emerald"
        >
          <div className="space-y-4 pt-2">
            <TopNBars
              data={stats.yearly.map((y) => ({
                label: `Mean ${y.year}`,
                value: y.mean,
              }))}
              unit="km/s"
              accent="emerald"
              formatter={(v) => fmt(v, 3)}
            />
            <TopNBars
              data={stats.yearly.map((y) => ({
                label: `Median ${y.year}`,
                value: y.median,
              }))}
              unit="km/s"
              accent="emerald"
              formatter={(v) => fmt(v, 3)}
            />
            <p className="text-[11px] leading-relaxed text-slate-500">
              Yearly mean and median velocities are nearly identical, so the encounter-speed
              profile of the NEO population is stable across 2024–2025.
            </p>
          </div>
        </Panel>
      </div>

      {/* Boxplot */}
      <Panel
        title="Velocity Boxplot — Overall and by Year"
        description="Quartile spread of relative velocity with 1.5 × IQR whiskers and statistically detected outliers."
        icon={Gauge}
        accent="emerald"
      >
        <BoxPlotChart boxes={stats.boxes} />
      </Panel>

      {/* IQR outlier analysis */}
      <Panel
        title="IQR Outlier Analysis"
        description="Records beyond 1.5 × IQR from the quartiles — flagged statistically, not as hazards."
        icon={AlertTriangle}
        accent="amber"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-lime-400/25 bg-lime-400/5 p-5 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lime-300/80">
              Statistical outliers detected
            </p>
            <p className="mt-2 font-display text-4xl font-bold text-lime-300 tabular">
              {stats.outlierCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {((stats.outlierCount / stats.n) * 100).toFixed(2)}% of {stats.n.toLocaleString("en-US")} records
            </p>
          </div>
          <div className="lg:col-span-2">
            <div className="grid grid-cols-2 gap-3">
              <StatTile label="Lower fence (Q1 − 1.5·IQR)" value={fmt(stats.outlierLowBound, 3)} sub="km/s" accent="emerald" />
              <StatTile label="Upper fence (Q3 + 1.5·IQR)" value={fmt(stats.outlierHighBound, 3)} sub="km/s" accent="rose" />
            </div>
            <p className="mt-3 rounded-lg border border-slate-700/50 bg-slate-900/40 p-3.5 text-[11.5px] leading-relaxed text-slate-400">
              These <span className="font-semibold text-lime-300">{stats.outlierCount} records</span> are
              simply the fastest encounters relative to the population&apos;s quartile spread — a
              purely statistical label computed with the standard 1.5 × IQR rule.{" "}
              <span className="text-slate-200">They are not classified as dangerous asteroids.</span> High
              relative velocity does not by itself imply impact risk; no risk assessment is performed
              anywhere in this project.
            </p>
          </div>
        </div>
      </Panel>

      {/* Top 10 fastest */}
      <Panel
        title="Top 10 Fastest Approaches"
        description="The ten highest relative-velocity encounters in the dataset."
        icon={Zap}
        accent="rose"
        bodyClassName="px-0 pb-0 sm:px-0"
      >
        <div className="overflow-x-auto">
          <table className="cw-table w-full">
            <thead>
              <tr>
                <th>#</th>
                <th>Designation</th>
                <th>Close-approach date</th>
                <th className="text-right">Velocity (km/s)</th>
                <th className="text-right">Distance (AU)</th>
                <th className="text-right">v infinity (km/s)</th>
                <th>Orbit ID</th>
              </tr>
            </thead>
            <tbody>
              {stats.fastest.map((r, i) => (
                <tr key={`${r.des}-${r.cd}`}>
                  <td className="text-slate-500 tabular">{i + 1}</td>
                  <td className="font-display font-semibold text-lime-300">{r.des}</td>
                  <td className="text-slate-400">{fmtDate(r.cd)}</td>
                  <td className="text-right font-semibold text-slate-100 tabular">{fmt(r.v_rel, 3)}</td>
                  <td className="text-right text-emerald-300 tabular">{fmt(r.dist, 6)}</td>
                  <td className="text-right text-slate-400 tabular">{fmt(r.v_inf, 3)}</td>
                  <td className="text-slate-500 tabular">{r.orbit_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
