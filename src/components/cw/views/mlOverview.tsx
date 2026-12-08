"use client";

import { useMemo } from "react";
import { BrainCircuit, Target, Crosshair, Gauge, Sigma, Layers } from "lucide-react";
import { useMlReports } from "../ml/useMlReports";
import { Panel, KpiCard, StatTile, SkeletonPanel } from "../ui";
import { fmt } from "@/lib/cw/stats";

export function MlOverviewView() {
  const { reports, loading, error } = useMlReports();

  const tuned = useMemo(
    () => reports?.evaluation.find((e) => e.model.startsWith("Tuned")) ?? null,
    [reports]
  );

  if (loading) return <SkeletonPanel className="h-96" />;
  if (error || !reports || !tuned) {
    return (
      <Panel title="ML Overview" accent="emerald" glow>
        <p className="text-sm text-rose-300">
          ML report data could not be loaded{error ? `: ${error}` : "."} The reports are generated
          from ml/reports/*.csv by scripts/gen_ml_reports.py.
        </p>
      </Panel>
    );
  }

  const { dataset, split, hyper, provenance } = reports;

  return (
    <div className="space-y-4">
      <Panel
        title="Machine Learning Overview"
        description="Supervised regression on the CosmicWatch dataset — predicting relative velocity from approach geometry. Every number below comes from the real ml/reports reports."
        icon={BrainCircuit}
        accent="emerald"
        glow
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          <KpiCard
            label="Training Records"
            value={split.nTrain.toLocaleString("en-US")}
            description="Records used to train the models after the chronological split."
            icon={Layers}
            accent="emerald"
          />

          <KpiCard
            label="Testing Records"
            value={split.nTest.toLocaleString("en-US")}
            description="Unseen records reserved for final model evaluation."
            icon={Layers}
            accent="lime"
/>
          <KpiCard
            label="Input Features"
            value={String(dataset.featureCount)}
            description="dist, dist_min, dist_max, h, year, month, day."
            icon={Sigma}
            accent="lime"
          />
          <KpiCard
            label="Target Variable"
            value="v_rel"
            unit="km/s"
            description="Relative velocity of the asteroid with respect to Earth at closest approach."
            icon={Target}
            accent="amber"
          />
          <KpiCard
            label="Best Model"
            value="Tuned GB"
            description="Gradient Boosting after GridSearchCV hyperparameter tuning — best RMSE and R² of all candidates."
            icon={Gauge}
            accent="emerald"
            featured
          />
          <KpiCard
            label="Test RMSE"
            value={fmt(tuned.rmse, 4)}
            unit="km/s"
            description="Root-mean-square error on the held-out chronological test set."
            icon={Crosshair}
            accent="amber"
          />
          <KpiCard
            label="Test MAE"
            value={fmt(tuned.mae, 4)}
            unit="km/s"
            description="Mean absolute error on the held-out test set."
            icon={Crosshair}
            accent="lime"
          />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel title="Headline Metrics" description="Tuned Gradient Boosting, held-out test set." accent="emerald">
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="RMSE" value={`${fmt(tuned.rmse, 4)} km/s`} accent="amber" />
            <StatTile label="MAE" value={`${fmt(tuned.mae, 4)} km/s`} accent="lime" />
            <StatTile label="MSE" value={fmt(tuned.mse, 4)} accent="amber" />
            <StatTile label="R²" value={fmt(tuned.r2, 4)} accent="lime" />
            <StatTile
              label="Best CV RMSE"
              value={`${fmt(hyper.best.mean_cv_rmse, 4)} km/s`}
              sub={`${hyper.nFolds}-fold cross-validation`}
              accent="emerald"
            />
            <StatTile
              label="Train / Test Split"
              value={`${split.nTrain.toLocaleString("en-US")} / ${split.nTest.toLocaleString("en-US")}`}
              sub="chronological 80/20 by approach date"
              accent="emerald"
            />
          </div>
        </Panel>

        <Panel
          title="Honest Performance Statement"
          description="Read this before quoting any metric."
          accent="amber"
        >
          <p className="text-[12.5px] leading-relaxed text-slate-300">
            The model&apos;s predictive power is <span className="font-semibold text-amber-300">modest</span>.
            An R² of {fmt(tuned.r2, 4)} means the features explain only about{" "}
            {fmt(tuned.r2 * 100, 1)}% of the variance in relative velocity; a naïve model that always
            predicts the mean velocity would score R² = 0. In practical terms, the model is a
            statistical demonstration of a weak signal — relative velocity is largely independent of
            how close an object passes.
          </p>
          <p className="mt-3 text-[12.5px] leading-relaxed text-slate-400">
            This is exactly what the Correlation Analysis page shows: the Pearson correlation between
            distance and velocity is near zero. The ML pipeline quantifies that limit honestly rather
            than overstating it. Predictions from the Prediction Lab are <span className="text-amber-200">statistical
            estimates, not orbital dynamics</span>.
          </p>
        </Panel>

        <Panel title="Data Provenance" description="Which dataset the ML pages describe." accent="emerald">
          <p className="text-[12.5px] leading-relaxed text-slate-300">
            The ML pipeline was trained on the{" "}
            <span className="font-semibold text-emerald-300">{dataset.rows.toLocaleString("en-US")}-record</span>{" "}
            extraction current at training time ({dataset.features.join(", ")} → {dataset.target}).
          </p>
          <p className="mt-3 text-[12px] leading-relaxed text-slate-400">{provenance.datasetNote}</p>
          <p className="mt-3 rounded-lg border border-slate-700/40 bg-slate-900/40 p-3 text-[11px] leading-relaxed text-slate-500">
            {provenance.note}
          </p>
        </Panel>
      </div>
    </div>
  );
}
