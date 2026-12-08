"use client";

import { SlidersHorizontal, Grid3x3, Trophy } from "lucide-react";
import { useMlReports } from "../ml/useMlReports";
import { Panel, StatTile, SkeletonPanel } from "../ui";
import { TopNBars } from "../charts";
import { fmt } from "@/lib/cw/stats";

export function MlTuningView() {
  const { reports, loading, error } = useMlReports();

  if (loading) return <SkeletonPanel className="h-96" />;
  if (error || !reports) {
    return (
      <Panel title="Hyperparameter Tuning" accent="emerald">
        <p className="text-sm text-rose-300">ML report data could not be loaded{error ? `: ${error}` : "."}</p>
      </Panel>
    );
  }

  const { hyper } = reports;
  const bp = hyper.best.params;
  const paramRows: { name: string; value: string; meaning: string }[] = [
    { name: "learning_rate", value: String(bp.learning_rate), meaning: "How much each tree contributes — small values need more trees but generalize better." },
    { name: "max_depth", value: String(bp.max_depth), meaning: "Maximum tree depth — 2 keeps each tree very simple, fighting overfitting." },
    { name: "min_samples_leaf", value: String(bp.min_samples_leaf), meaning: "Minimum samples in a leaf — higher values smooth predictions." },
    { name: "min_samples_split", value: String(bp.min_samples_split), meaning: "Minimum samples needed to split a node — another overfitting brake." },
    { name: "n_estimators", value: String(bp.n_estimators), meaning: "Number of boosting stages (trees) in the ensemble." },
  ];

  return (
    <div className="space-y-4">
      <Panel
        title="Hyperparameter Tuning — GridSearchCV"
        description="An exhaustive search over the Gradient Boosting hyperparameter grid, scored with cross-validated RMSE on the training data only. Source: ml/reports/hyperparameter_results.csv."
        icon={SlidersHorizontal}
        accent="emerald"
        glow
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="Parameter combinations" value={hyper.nCombos.toLocaleString("en-US")} sub="every grid point evaluated" accent="emerald" />
          <StatTile label="Cross-validation folds" value={String(hyper.nFolds)} sub="chronological date-grouped splits" accent="lime" />
          <StatTile label="Total model fits" value={hyper.nFits.toLocaleString("en-US")} sub={`${hyper.nCombos} combinations × ${hyper.nFolds} folds`} accent="amber" />
          <StatTile label="Best CV RMSE" value={`${fmt(hyper.best.mean_cv_rmse, 4)} km/s`} sub={`± ${fmt(hyper.best.std_cv_rmse, 4)} across folds`} accent="emerald" />
        </div>
        <div className="mt-4 rounded-lg border border-slate-700/40 bg-slate-900/40 p-4">
          <p className="text-[12.5px] leading-relaxed text-slate-300">
            <span className="font-semibold text-emerald-300">Why tune at all?</span> Model quality often
            depends more on hyperparameters than on the algorithm choice itself. GridSearchCV trains
            and cross-validates a model for every combination in the grid and ranks them, so the final
            configuration is chosen by measured generalization error rather than guesswork. Because the
            folds are chronological date-grouped splits (from ml/splits.py), the score reflects how the
            model performs on <span className="text-slate-200">future</span> dates, not memorized ones.
          </p>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Winning Configuration" description="Rank-1 grid point — also the settings behind ml/models/best_model.pkl." icon={Trophy} accent="amber">
          <table className="w-full text-left text-[12px]">
            <tbody className="divide-y divide-slate-800/60">
              {paramRows.map((r) => (
                <tr key={r.name}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-slate-200">{r.name}</td>
                  <td className="py-2.5 pr-4 tabular font-bold text-amber-300">{r.value}</td>
                  <td className="py-2.5 text-[11.5px] leading-snug text-slate-400">{r.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
            The search selected a deliberately conservative model: depth-2 trees, a learning rate of
            {` ${bp.learning_rate}`} and only {bp.n_estimators} stages. Simple and small beats deep and
            large on this dataset — another hint that the learnable signal is limited.
          </p>
        </Panel>

        <Panel title="Top 10 Grid Points" description="Mean cross-validated RMSE (km/s) for the ten best-ranked combinations — lower is better." icon={Grid3x3} accent="emerald">
          <TopNBars
            data={hyper.top10.map((r) => ({
              label: `lr ${r.params.learning_rate} · d${r.params.max_depth} · leaf${r.params.min_samples_leaf} · split${r.params.min_samples_split} · n${r.params.n_estimators}`,
              value: r.mean_cv_rmse,
              sub: `rank ${r.rank} · ± ${fmt(r.std_cv_rmse, 3)}`,
            }))}
            unit="km/s"
            formatter={(v) => fmt(v, 4)}
            accent="emerald"
          />
          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
            The top configurations cluster tightly around {fmt(hyper.best.mean_cv_rmse, 3)}–
            {fmt(hyper.cvRmseMax > hyper.best.mean_cv_rmse ? hyper.top10[hyper.top10.length - 1].mean_cv_rmse : hyper.best.mean_cv_rmse, 3)} km/s,
            while the worst grid point reaches {fmt(hyper.cvRmseMax, 3)} km/s — tuning matters, but it
            cannot conjure signal that the features do not carry.
          </p>
        </Panel>
      </div>
    </div>
  );
}
