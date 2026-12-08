"use client";

import { useMemo } from "react";
import { Network, Info, TrendingDown } from "lucide-react";
import { useCosmicWatch } from "../store";
import { Panel, StatTile, HistoricalBadge } from "../ui";
import { CorrelationHeatmap, ScatterPlot } from "../charts";
import { pearson, fmt } from "@/lib/cw/stats";
import type { AsteroidRecord } from "@/lib/cw/types";

const HEATMAP_VARS = ["dist", "dist_min", "dist_max", "v_rel", "v_inf", "h"] as const;

const VAR_LABELS: Record<string, string> = {
  dist: "Close-approach distance (AU)",
  dist_min: "Minimum distance bound (AU)",
  dist_max: "Maximum distance bound (AU)",
  v_rel: "Relative velocity (km/s)",
  v_inf: "Velocity at infinity (km/s)",
  h: "Absolute magnitude (mag)",
};

function pairwise(records: AsteroidRecord[], a: string, b: string): [number, number][] {
  const out: [number, number][] = [];
  for (const r of records) {
    const x = r[a as keyof AsteroidRecord] as number | null;
    const y = r[b as keyof AsteroidRecord] as number | null;
    if (x != null && y != null && Number.isFinite(x) && Number.isFinite(y)) out.push([x, y]);
  }
  return out;
}

export function CorrelationView() {
  const { records } = useCosmicWatch();

  const { matrix, nByPair, rDistVel } = useMemo(() => {
    const matrix: number[][] = HEATMAP_VARS.map((a) =>
      HEATMAP_VARS.map((b) => {
        if (a === b) return 1;
        return pearson(pairwise(records, a, b));
      })
    );
    const nByPair: number[][] = HEATMAP_VARS.map((a) =>
      HEATMAP_VARS.map((b) => pairwise(records, a, b).length)
    );
    const rDistVel = matrix[0][3];
    return { matrix, nByPair, rDistVel };
  }, [records]);

  // strongest absolute off-diagonal pairs
  const strongest = useMemo(() => {
    const pairs: { a: string; b: string; r: number; n: number }[] = [];
    for (let i = 0; i < HEATMAP_VARS.length; i++) {
      for (let j = i + 1; j < HEATMAP_VARS.length; j++) {
        pairs.push({
          a: HEATMAP_VARS[i],
          b: HEATMAP_VARS[j],
          r: matrix[i][j],
          n: nByPair[i][j],
        });
      }
    }
    return pairs.sort((x, y) => Math.abs(y.r) - Math.abs(x.r)).slice(0, 5);
  }, [matrix, nByPair]);

  const strength = (r: number) => {
    const a = Math.abs(r);
    if (a < 0.1) return "negligible";
    if (a < 0.3) return "weak";
    if (a < 0.5) return "moderate";
    if (a < 0.7) return "strong";
    return "very strong";
  };

  return (
    <div className="cw-fade-up space-y-4">
      {/* Headline statistic */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="panel panel-glow-violet relative overflow-hidden p-6 lg:col-span-1">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-lime-400/15 blur-3xl" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-lime-300/90">
            Pearson r · distance × relative velocity
          </p>
          <p className="mt-3 font-display text-5xl font-bold text-slate-50 tabular text-glow-violet">
            {fmt(rDistVel, 4)}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <TrendingDown className="h-4 w-4 text-lime-300" />
            <span className="rounded-full border border-lime-400/25 bg-lime-400/10 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-lime-300">
              {strength(rDistVel)} · negative
            </span>
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-500">
            Computed from all {nByPair[0][3].toLocaleString("en-US")} complete (dist, v_rel) pairs in
            the historical dataset.
          </p>
        </div>

        <Panel
          title="Plain-Language Interpretation"
          description="What this correlation does — and does not — tell us."
          icon={Info}
          accent="emerald"
          className="lg:col-span-2"
        >
          <div className="space-y-3 text-[13px] leading-relaxed text-slate-300">
            <p>
              The observed linear correlation between close-approach distance and relative velocity
              is <span className="font-semibold text-lime-300">r = {fmt(rDistVel, 4)}</span> — an
              extremely weak negative relationship. Distance explains only r² ≈{" "}
              <span className="font-semibold tabular">{fmt(rDistVel * rDistVel * 100, 2)}%</span> of
              the variance in velocity, which is practically no shared linear structure at all.
            </p>
            <p>
              In plain terms: <span className="text-slate-100">within this dataset, faster asteroids
              do not systematically pass closer or farther away.</span> The tiny negative sign means
              the nearest encounters trend very slightly toward lower speeds, but the effect is so
              small it is close to statistical noise for a sample of this size.
            </p>
            <p className="rounded-lg border border-lime-400/20 bg-lime-400/5 p-3 text-[12px] text-lime-200/90">
              Correlation is not causation. This number describes association between two measured
              quantities in a historical sample — it does not imply that one causes the other, and
              this project makes no causal or hazard claims.
            </p>
          </div>
        </Panel>
      </div>

      {/* Scatter + heatmap */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel
          title="Distance vs Relative Velocity — Interactive Scatter"
          description="Hover any point for designation, date, distance (AU + lunar distances) and velocity."
          icon={Network}
          accent="emerald"
          right={<HistoricalBadge />}
        >
          <ScatterPlot points={records.map((r) => ({ des: r.des, cd: r.cd, dist: r.dist, v_rel: r.v_rel }))} height={360} />
        </Panel>
        <Panel
          title="Correlation Heatmap"
          description="Pairwise Pearson coefficients across six orbital and physical variables (complete cases)."
          icon={Network}
          accent="emerald"
        >
          <div className="pt-2">
            <CorrelationHeatmap vars={[...HEATMAP_VARS]} matrix={matrix} />
          </div>
        </Panel>
      </div>

      {/* Strongest pairs */}
      <Panel
        title="Strongest Variable Relationships"
        description="Ranked by absolute Pearson r — note that the headline distance × velocity pair is absent from the top."
        icon={TrendingDown}
        accent="emerald"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {strongest.map((p) => (
            <div key={`${p.a}-${p.b}`} className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
              <p className="font-mono text-[11.5px] text-slate-300">
                {p.a} <span className="text-slate-600">×</span> {p.b}
              </p>
              <div className="mt-2 flex items-baseline justify-between">
                <span className={`font-display text-xl font-bold tabular ${p.r >= 0 ? "text-emerald-300" : "text-lime-300"}`}>
                  {fmt(p.r, 4)}
                </span>
                <span className="text-[11px] capitalize text-slate-500">{strength(p.r)}</span>
              </div>
              <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-600">
                n = {p.n.toLocaleString("en-US")} complete pairs · {VAR_LABELS[p.a]} × {VAR_LABELS[p.b]}
              </p>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3 sm:col-span-2 xl:col-span-1">
            <StatTile
              label="dist × dist_min"
              value={fmt(matrix[0][1], 3)}
              sub="near-perfect: bounds track dist"
              accent="emerald"
            />
            <StatTile
              label="dist × v_rel"
              value={fmt(matrix[0][3], 3)}
              sub="the headline (negligible) result"
              accent="emerald"
            />
          </div>
        </div>
      </Panel>
    </div>
  );
}
