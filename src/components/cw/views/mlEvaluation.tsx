"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  BarChart,
  Bar,
} from "recharts";
import { LineChart, Image as ImageIcon, Scale } from "lucide-react";
import { useMlReports } from "../ml/useMlReports";
import { Panel, StatTile, SkeletonPanel } from "../ui";
import { fmt } from "@/lib/cw/stats";

const AXIS = { fill: "#64748b", fontSize: 11 };
const TOOLTIP_STYLE = {
  backgroundColor: "rgba(10,15,26,0.95)",
  border: "1px solid rgba(71,85,105,0.5)",
  borderRadius: 8,
  fontSize: 12,
  color: "#e2e8f0",
};

export function MlEvaluationView() {
  const { reports, loading, error } = useMlReports();

  const { points, residualBins } = useMemo(() => {
    if (!reports) return { points: [], residualBins: [] };
    const pts = reports.predictions.sample.map((d) => ({ x: d.actual, tuned: d.tuned, baseline: d.baseline }));
    const res = reports.predictions.residualsTuned;
    const min = Math.min(...res);
    const max = Math.max(...res);
    const nBins = 15;
    const width = (max - min) / nBins || 1;
    const counts = new Array(nBins).fill(0);
    for (const v of res) {
      const idx = Math.min(nBins - 1, Math.max(0, Math.floor((v - min) / width)));
      counts[idx] += 1;
    }
    const bins = counts.map((c, i) => ({
      label: `${(min + i * width).toFixed(1)}`,
      value: c,
    }));
    return { points: pts, residualBins: bins };
  }, [reports]);

  if (loading) return <SkeletonPanel className="h-96" />;
  if (error || !reports) {
    return (
      <Panel title="Model Evaluation" accent="emerald">
        <p className="text-sm text-rose-300">ML report data could not be loaded{error ? `: ${error}` : "."}</p>
      </Panel>
    );
  }

  const { predictions, evaluation } = reports;
  const tuned = evaluation.find((e) => e.model.startsWith("Tuned"))!;
  const baseline = evaluation.find((e) => e.model.startsWith("Baseline"))!;

  return (
    <div className="space-y-4">
      <Panel
        title="Model Evaluation — Held-Out Test Set"
        description={`Diagnostics computed on the ${predictions.nTest.toLocaleString("en-US")} chronologically held-out test rows (ml/reports/predictions.csv, final_evaluation.csv).`}
        icon={LineChart}
        accent="emerald"
        glow
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="RMSE (tuned)" value={`${fmt(tuned.rmse, 4)} km/s`} accent="amber" />
          <StatTile label="MAE (tuned)" value={`${fmt(tuned.mae, 4)} km/s`} accent="lime" />
          <StatTile label="R² (tuned)" value={fmt(tuned.r2, 4)} accent="amber" />
          <StatTile label="MSE (tuned)" value={fmt(tuned.mse, 4)} accent="lime" />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <StatTile
            label="Residual mean (actual − predicted)"
            value={`${fmt(predictions.residualMean, 4)} km/s`}
            sub="close to zero ⇒ no systematic bias"
            accent="emerald"
          />
          <StatTile
            label="Residual std"
            value={`${fmt(predictions.residualStd, 4)} km/s`}
            sub="typical size of a prediction miss"
            accent="emerald"
          />
        </div>
      </Panel>

      <Panel
        title="Actual vs Predicted — Interactive"
        description="Each point is one test record (subsampled for rendering). The closer the cloud hugs the diagonal, the better the model — here the spread is wide, which is the honest picture."
        icon={Scale}
        accent="emerald"
      >
        <div style={{ height: 360 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 16, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="x"
                name="Actual v_rel"
                unit=" km/s"
                tick={AXIS}
                tickLine={false}
                axisLine={{ stroke: "rgba(107,149,203,0.3)" }}
                domain={[0, 40]}
              />
              <YAxis
                type="number"
                dataKey="tuned"
                name="Predicted v_rel"
                unit=" km/s"
                tick={AXIS}
                tickLine={false}
                axisLine={false}
                domain={[0, 40]}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number | string) => `${Number(v).toFixed(2)} km/s`} />
              <ReferenceLine
                segment={[
                  { x: 0, y: 0 },
                  { x: 40, y: 40 },
                ]}
                stroke="#a3e635"
                strokeDasharray="6 4"
                label={{ value: "perfect prediction", fill: "#a3e635", fontSize: 11, position: "insideBottomRight" }}
              />
              <Scatter data={points} fill="#20c968" fillOpacity={0.55} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-500">
          The model compresses most predictions into a narrow band (roughly 8–14 km/s) regardless of
          the true velocity — it captures the average behaviour, not the extremes.
        </p>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title="Residual Distribution — Tuned Model"
          description="Histogram of actual − predicted on the test set; a roughly symmetric shape centred on zero is the goal."
          icon={LineChart}
          accent="amber"
        >
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={residualBins} margin={{ top: 8, right: 8, bottom: 22, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={AXIS} tickLine={false} axisLine={{ stroke: "rgba(107,149,203,0.3)" }} label={{ value: "residual (km/s)", fill: "#64748b", fontSize: 11, position: "insideBottom", offset: -14 }} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number | string) => [String(v), "test rows"]} />
                <Bar dataKey="value" fill="#f0b429" fillOpacity={0.8} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel
          title="Baseline vs Tuned"
          description="Same algorithm (Gradient Boosting), before and after GridSearchCV tuning. Source: ml/reports/final_evaluation.csv."
          icon={Scale}
          accent="emerald"
        >
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-slate-700/50 text-[10.5px] uppercase tracking-[0.1em] text-slate-500">
                <th className="py-2 pr-4 font-semibold">Model</th>
                <th className="py-2 pr-4 font-semibold">MAE</th>
                <th className="py-2 pr-4 font-semibold">MSE</th>
                <th className="py-2 pr-4 font-semibold">RMSE</th>
                <th className="py-2 font-semibold">R²</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {evaluation.map((r) => (
                <tr key={r.model}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-200">{r.model}</td>
                  <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(r.mae, 4)}</td>
                  <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(r.mse, 4)}</td>
                  <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(r.rmse, 4)}</td>
                  <td className="py-2.5 tabular text-slate-300">{fmt(r.r2, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-3 rounded-lg border border-slate-700/40 bg-slate-900/40 p-3 text-[11.5px] leading-relaxed text-slate-400">
            Tuning improves RMSE by {fmt(baseline.rmse - tuned.rmse, 4)} km/s and lifts R² from{" "}
            {fmt(baseline.r2, 4)} to {fmt(tuned.r2, 4)} — a real but modest gain, consistent with the
            weak feature signal documented on the ML Overview page.
          </div>
        </Panel>
      </div>

      <Panel
        title="Pipeline Report Figures"
        description="The original diagnostic images produced by ml/evaluate.py — included exactly as generated, not recreated."
        icon={ImageIcon}
        accent="emerald"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <figure>
            <img src="/ml/actual_vs_predicted.png" alt="Actual vs predicted scatter from the ML pipeline evaluation" className="w-full rounded-lg border border-slate-700/40" loading="lazy" />
            <figcaption className="mt-1.5 text-center text-[11px] text-slate-500">ml/reports/actual_vs_predicted.png</figcaption>
          </figure>
          <figure>
            <img src="/ml/residual_analysis.png" alt="Residual analysis from the ML pipeline evaluation" className="w-full rounded-lg border border-slate-700/40" loading="lazy" />
            <figcaption className="mt-1.5 text-center text-[11px] text-slate-500">ml/reports/residual_analysis.png</figcaption>
          </figure>
        </div>
      </Panel>
    </div>
  );
}
