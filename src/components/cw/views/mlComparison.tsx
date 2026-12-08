"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { useMlReports } from "../ml/useMlReports";
import { Panel, SkeletonPanel } from "../ui";
import { fmt } from "@/lib/cw/stats";

const AXIS = { fill: "#64748b", fontSize: 11 };
const TOOLTIP_STYLE = {
  backgroundColor: "rgba(10,15,26,0.95)",
  border: "1px solid rgba(71,85,105,0.5)",
  borderRadius: 8,
  fontSize: 12,
  color: "#e2e8f0",
};

const SHORT: Record<string, string> = {
  "Linear Regression": "Linear Reg.",
  "Decision Tree": "Decision Tree",
  "Random Forest": "Random Forest",
  "Gradient Boosting": "Gradient Boost.",
};

export function MlComparisonView() {
  const { reports, loading, error } = useMlReports();

  const data = useMemo(
    () =>
      reports?.comparison.map((r) => ({
        name: SHORT[r.model] ?? r.model,
        MAE: r.mae,
        RMSE: r.rmse,
        MSE: r.mse,
        R2: r.r2,
      })) ?? [],
    [reports]
  );

  if (loading) return <SkeletonPanel className="h-96" />;
  if (error || !reports) {
    return (
      <Panel title="Model Comparison" accent="emerald">
        <p className="text-sm text-rose-300">ML report data could not be loaded{error ? `: ${error}` : "."}</p>
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      <Panel
        title="Model Comparison — Four Baselines"
        description="All four models were trained with the same chronological split and StandardScaler pipeline, then evaluated on the same held-out test set. Source: ml/reports/model_comparison.csv."
        icon={BarChart3}
        accent="emerald"
        glow
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[12px]">
            <thead>
              <tr className="border-b border-slate-700/50 text-[10.5px] uppercase tracking-[0.1em] text-slate-500">
                <th className="py-2 pr-4 font-semibold">Model</th>
                <th className="py-2 pr-4 font-semibold">MAE (km/s)</th>
                <th className="py-2 pr-4 font-semibold">MSE</th>
                <th className="py-2 pr-4 font-semibold">RMSE (km/s)</th>
                <th className="py-2 pr-4 font-semibold">R²</th>
                <th className="py-2 font-semibold">Reading</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {reports.comparison.map((r) => {
                const best = r.model === "Gradient Boosting";
                return (
                  <tr key={r.model} className={best ? "bg-emerald-400/5" : undefined}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-200">
                      {r.model}
                      {best && <span className="ml-2 rounded bg-emerald-400/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300">best</span>}
                    </td>
                    <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(r.mae, 4)}</td>
                    <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(r.mse, 4)}</td>
                    <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(r.rmse, 4)}</td>
                    <td className="py-2.5 pr-4 tabular text-slate-300">{fmt(r.r2, 4)}</td>
                    <td className="py-2.5 text-[11.5px] text-slate-400">
                      {best
                        ? "Lowest error and the only clearly positive R²."
                        : r.model === "Decision Tree"
                        ? "Worst performer — a single unconstrained tree overfits the training data."
                        : r.model === "Linear Regression"
                        ? "Strong for a linear model; velocity is weakly but not linearly related to the features."
                        : "Ensemble of unconstrained trees; close to linear regression here."}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="Error Metrics Side by Side"
        description="Lower is better for MAE, MSE and RMSE; higher is better for R². Note the separate scale: R² is dimensionless and near zero for every model."
        icon={BarChart3}
        accent="emerald"
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 12, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "rgba(107,149,203,0.3)" }} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number | string) => Number(v).toFixed(4)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="MAE" fill="#20c968" fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={34} />
                <Bar dataKey="RMSE" fill="#a3e635" fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 12, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: "rgba(107,149,203,0.3)" }} />
                <YAxis tick={AXIS} tickLine={false} axisLine={false} width={44} domain={[-1.2, 0.6]} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number | string) => Number(v).toFixed(4)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="R2" name="R²" fill="#f0b429" fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-500">
          Left: MAE and RMSE in km/s. Right: R² — the Decision Tree scores below zero, meaning it
          predicts worse than predicting the mean; Gradient Boosting is the only model that adds real
          (if modest) signal.
        </p>
      </Panel>
    </div>
  );
}
