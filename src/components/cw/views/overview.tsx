"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import {
  Orbit,
  CalendarDays,
  Gauge,
  Ruler,
  ArrowDownToLine,
  Zap,
  Info,
  Move3d,
} from "lucide-react";
import { useCosmicWatch } from "../store";
import { Panel, KpiCard, StatTile, HistoricalBadge } from "../ui";
import { HistogramChart, YearlyBarChart, ScatterPlot } from "../charts";
import {
  mean,
  median,
  histogram,
  pearson,
  fmt,
  fmtAU,
  fmtKms,
  fmtDate,
  fmtLunar,
  yearOf,
} from "@/lib/cw/stats";

/* WebGL runs client-side only; the 3D bundle is split out of the main chunk */
const CosmicScene = dynamic(() => import("../three/CosmicScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="relative h-12 w-12">
          <div className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/90 shadow-[0_0_18px_rgba(32,201,104,0.6)]" />
          <div className="absolute inset-0 animate-spin rounded-full border border-emerald-300/25 [animation-duration:2.4s]">
            <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-lime-300" />
          </div>
        </div>
        <p className="text-[11px] text-slate-500">Loading 3D mission view…</p>
      </div>
    </div>
  ),
});

export function OverviewView() {
  const { records } = useCosmicWatch();

  const stats = useMemo(() => {
    const dists = records.map((r) => r.dist);
    const vels = records.map((r) => r.v_rel);
    const y2024 = records.filter((r) => yearOf(r.cd) === 2024).length;
    const y2025 = records.filter((r) => yearOf(r.cd) === 2025).length;
    const closest = [...records].sort((a, b) => a.dist - b.dist)[0];
    const fastest = [...records].sort((a, b) => b.v_rel - a.v_rel)[0];
    const r = pearson(records.map((rr) => [rr.dist, rr.v_rel] as [number, number]));
    return {
      total: records.length,
      y2024,
      y2025,
      meanDist: mean(dists),
      medianDist: median([...dists].sort((a, b) => a - b)),
      meanVel: mean(vels),
      medianVel: median([...vels].sort((a, b) => a - b)),
      distBins: histogram(dists, 40),
      velBins: histogram(vels, 40),
      closest,
      fastest,
      r,
    };
  }, [records]);

  if (!stats.closest || !stats.fastest) return null;

  return (
    <div className="cw-fade-up space-y-4">
      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="Total Close Approaches"
          value={stats.total.toLocaleString("en-US")}
          description="Verified records of NEOs passing within 0.05 AU of Earth."
          icon={Orbit}
          accent="emerald"
        />
        <KpiCard
          label="2024 Approaches"
          value={stats.y2024.toLocaleString("en-US")}
          description="Close approaches recorded during calendar year 2024."
          icon={CalendarDays}
          accent="emerald"
        />
        <KpiCard
          label="2025 Approaches"
          value={stats.y2025.toLocaleString("en-US")}
          description="Close approaches recorded during calendar year 2025."
          icon={CalendarDays}
          accent="emerald"
        />
        <KpiCard
          label="Avg Relative Velocity"
          value={fmt(stats.meanVel, 3)}
          unit="km/s"
          description={`Median ${fmt(stats.medianVel, 3)} km/s across all encounters.`}
          icon={Gauge}
          accent="amber"
        />
        <KpiCard
          label="Avg Distance"
          value={fmt(stats.meanDist, 6)}
          unit="AU"
          description={`Median ${fmt(stats.medianDist, 5)} AU ≈ ${fmtLunar(stats.medianDist)} lunar distances.`}
          icon={Ruler}
          accent="rose"
        />
      </div>

      {/* Compact 3D mission view */}
      <Panel
        title="3D Mission View"
        description="Live schematic scene — click an asteroid to inspect its verified record, or open 3D Intelligence for the full experience."
        icon={Move3d}
        accent="emerald"
        glow
        bodyClassName="p-3 sm:p-4"
      >
        <div className="h-[440px] w-full sm:h-[520px] xl:h-[560px]">
          <CosmicScene compact />
        </div>
      </Panel>

      {/* Chart row — yearly + both distributions, per the reference composition */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel
          title="Yearly Close Approaches"
          description="Recorded approaches per calendar year, computed live from the dataset."
          icon={CalendarDays}
          accent="emerald"
        >
          <YearlyBarChart
            data={[
              { label: "2024", value: stats.y2024 },
              { label: "2025", value: stats.y2025 },
            ]}
            height={220}
          />
        </Panel>
        <Panel
          title="Distance Distribution"
          description="Close-approach distance in astronomical units (1 AU ≈ 149.6M km)."
          icon={Ruler}
          accent="emerald"
        >
          <HistogramChart bins={stats.distBins} accent="emerald" xLabel="Distance (AU)" height={220} />
        </Panel>
        <Panel
          title="Relative Velocity Distribution"
          description="Speed of each asteroid relative to Earth at closest approach (km/s)."
          icon={Gauge}
          accent="lime"
          className="lg:col-span-2 xl:col-span-1"
        >
          <HistogramChart bins={stats.velBins} accent="lime" xLabel="Velocity (km/s)" height={220} />
        </Panel>
      </div>

      {/* Scatter + extremes */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel
          title="Distance vs Relative Velocity"
          description={`Every recorded approach plotted by distance and speed. Pearson r = ${fmt(stats.r, 4)} — a very weak negative linear relationship.`}
          icon={Orbit}
          accent="emerald"
          className="xl:col-span-2"
          right={<HistoricalBadge />}
        >
          <ScatterPlot
            points={records.map((r) => ({ des: r.des, cd: r.cd, dist: r.dist, v_rel: r.v_rel }))}
            highlight={[
              { des: stats.closest.des, color: "#34d399" },
              { des: stats.fastest.des, color: "#a3e635" },
            ]}
          />
          <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-400/70" /> Approach record</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Closest (highlighted)</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-lime-400" /> Fastest (highlighted)</span>
          </div>
        </Panel>

        {/* Extreme approaches */}
        <div className="space-y-4">
          <div className="panel panel-glow-emerald relative overflow-hidden p-5">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-400/15 blur-3xl" />
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-300">
                <ArrowDownToLine className="h-3 w-3" /> Closest recorded approach
              </span>
            </div>
            <p className="mt-3 font-display text-2xl font-bold text-slate-50 text-glow-cyan">
              {stats.closest.des}
            </p>
            <p className="text-xs text-slate-500">{fmtDate(stats.closest.cd)}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <StatTile label="Distance" value={fmt(stats.closest.dist, 6)} sub={`AU ≈ ${fmtLunar(stats.closest.dist)} lunar distances`} accent="emerald" />
              <StatTile label="Velocity" value={fmt(stats.closest.v_rel, 3)} sub="km/s relative to Earth" accent="emerald" />
            </div>
          </div>

          <div className="panel panel-glow-violet relative overflow-hidden p-5">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-lime-400/10 blur-3xl" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/25 bg-lime-400/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-lime-300">
              <Zap className="h-3 w-3" /> Fastest recorded approach
            </span>
            <p className="mt-3 font-display text-2xl font-bold text-slate-50">
              {stats.fastest.des}
            </p>
            <p className="text-xs text-slate-500">{fmtDate(stats.fastest.cd)}</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <StatTile label="Velocity" value={fmt(stats.fastest.v_rel, 3)} sub="km/s relative to Earth" accent="rose" />
              <StatTile label="Distance" value={fmt(stats.fastest.dist, 6)} sub={`AU ≈ ${fmtLunar(stats.fastest.dist)} lunar distances`} accent="emerald" />
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/50 bg-slate-900/40 p-4">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <p className="text-[11px] leading-relaxed text-slate-500">
              These two highlights are the record extremes <span className="text-slate-300">within this historical
              2024–2025 dataset</span> — not predictions and not current events. No hazard
              assessment is implied.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
