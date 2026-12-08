"use client";

import { useMemo } from "react";
import { Table2, Database, SplitSquareHorizontal, CircleAlert } from "lucide-react";
import { useMlReports } from "../ml/useMlReports";
import { Panel, StatTile, SkeletonPanel } from "../ui";
import { TopNBars } from "../charts";
import { fmt } from "@/lib/cw/stats";
import { FEATURE_DOCS } from "@/lib/cw/ml";

export function MlDatasetView() {
  const { reports, loading, error } = useMlReports();

  const spread = useMemo(() => {
    if (!reports) return [];
    const { featureStats, features } = reports.dataset;
    return features.map((f) => {
      const s = featureStats[f];
      const range = s.max - s.min;
      return {
        label: f,
        value: range > 0 && range < 1 ? range : range,
        sub: `median ${fmt(s.median, 4)}`,
      };
    });
  }, [reports]);

  if (loading) return <SkeletonPanel className="h-96" />;
  if (error || !reports) {
    return (
      <Panel title="ML Dataset & Features" accent="emerald">
        <p className="text-sm text-rose-300">ML report data could not be loaded{error ? `: ${error}` : "."}</p>
      </Panel>
    );
  }

  const { dataset, split } = reports;
  const featureStats = dataset.featureStats;
  const cols = ["dist", "dist_min", "dist_max", "h", "year", "month", "day", "v_rel"];

  return (
    <div className="space-y-4">
      <Panel
        title="ML Dataset & Features"
        description="The exact table the scikit-learn pipeline consumed — ml/data/asteroid_ml_dataset.csv, produced by the ETL pipeline and ml/preprocess.py."
        icon={Table2}
        accent="emerald"
        glow
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="Records" value={dataset.rows.toLocaleString("en-US")} accent="emerald" />
          <StatTile label="Input features" value={String(dataset.featureCount)} sub="7 numeric columns" accent="lime" />
          <StatTile label="Target" value="v_rel (km/s)" accent="amber" />
          <StatTile
            label="Missing values"
            value={dataset.missingTotal.toLocaleString("en-US")}
            sub="across all rows and columns"
            accent={dataset.missingTotal === 0 ? "emerald" : "amber"}
          />
        </div>
      </Panel>

      <Panel
        title="Feature Dictionary"
        description="Seven inputs, one target. Statistics are computed from the actual dataset file."
        icon={Database}
        accent="emerald"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[12px]">
            <thead>
              <tr className="border-b border-slate-700/50 text-[10.5px] uppercase tracking-[0.1em] text-slate-500">
                <th className="py-2 pr-4 font-semibold">Column</th>
                <th className="py-2 pr-4 font-semibold">Unit</th>
                <th className="py-2 pr-4 font-semibold">Min</th>
                <th className="py-2 pr-4 font-semibold">Median</th>
                <th className="py-2 pr-4 font-semibold">Max</th>
                <th className="py-2 font-semibold">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {cols.map((c) => {
                const s = featureStats[c];
                const doc = FEATURE_DOCS[c];
                const isTarget = c === "v_rel";
                return (
                  <tr key={c} className={isTarget ? "bg-amber-400/5" : undefined}>
                    <td className="py-2.5 pr-4 font-mono font-semibold text-slate-200">
                      {c}
                      {isTarget && <span className="ml-2 rounded bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300">target</span>}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-400">{doc?.unit}</td>
                    <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(s.min, 6)}</td>
                    <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(s.median, 6)}</td>
                    <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(s.max, 6)}</td>
                    <td className="py-2.5 text-[11.5px] leading-snug text-slate-400">{doc?.description}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          No missing values and no imputation were needed: the seven features come from complete
          columns of the cleaned dataset, and records without them were outside the ML feature scope.
        </p>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title="Feature Spread"
          description="Range (max − min) of each feature on its native scale — note the very different magnitudes, which is why a StandardScaler sits inside the pipeline."
          icon={CircleAlert}
          accent="amber"
        >
          <TopNBars data={spread} unit="" formatter={(v) => fmt(v, 4)} accent="amber" />
        </Panel>

        <Panel
          title="Chronological Train/Test Split"
          description="80/20 split grouped by calendar date so no approach date leaks across the boundary."
          icon={SplitSquareHorizontal}
          accent="emerald"
        >
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Training rows" value={split.nTrain.toLocaleString("en-US")} sub="first 80% of approach dates" accent="emerald" />
            <StatTile label="Test rows" value={split.nTest.toLocaleString("en-US")} sub="last 20% of approach dates" accent="lime" />
            <StatTile label="Last training date" value={split.lastTrainDate} accent="emerald" />
            <StatTile label="First test date" value={split.firstTestDate} accent="lime" />
            <StatTile
              label="Records straddling boundary"
              value={String(split.recordsStraddling)}
              sub="same-date leakage across the split"
              accent={split.recordsStraddling === 0 ? "emerald" : "rose"}
            />
            <StatTile label="Split method" value="date-grouped" sub={split.method} accent="emerald" />
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
            Because the split is chronological, the model is always evaluated on approach dates it has
            never seen — a stricter and more honest protocol than a random split, which would let
            same-day records appear on both sides.
          </p>
        </Panel>
      </div>

      <Panel
        title="Dataset Preview"
        description="First 10 rows of ml/data/asteroid_ml_dataset.csv, exactly as stored."
        icon={Table2}
        accent="emerald"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[11.5px]">
            <thead>
              <tr className="border-b border-slate-700/50 text-[10.5px] uppercase tracking-[0.1em] text-slate-500">
                {cols.map((c) => (
                  <th key={c} className="py-2 pr-4 font-mono font-semibold">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono tabular text-slate-300">
              {dataset.preview.map((row, i) => (
                <tr key={i}>
                  {cols.map((c) => (
                    <td key={c} className="py-1.5 pr-4">{row[c]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
