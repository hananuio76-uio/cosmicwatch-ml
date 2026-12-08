"use client";

import { BookOpen, Database, Cpu, Layers, GitBranch, Save, CircleAlert, Cloud } from "lucide-react";
import { useMlReports } from "../ml/useMlReports";
import { Panel, SkeletonPanel } from "../ui";
import { fmt } from "@/lib/cw/stats";

export function MlInfoView() {
  const { reports, loading } = useMlReports();

  if (loading) return <SkeletonPanel className="h-96" />;
  const tuned = reports?.evaluation.find((e) => e.model.startsWith("Tuned"));

  return (
    <div className="space-y-4">
      <Panel
        title="About the ML Pipeline"
        description="How the machine-learning layer of CosmicWatch was built, from the NASA/JPL source data to the served model — and where its limits are."
        icon={BookOpen}
        accent="emerald"
        glow
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-bold text-emerald-300"><Database className="h-4 w-4" /> Dataset source</p>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
              The ML dataset (ml/data/asteroid_ml_dataset.csv) is derived from the{" "}
              <span className="text-slate-200">NASA/JPL SBDB Close-Approach Data API (cad.api)</span> via
              the CosmicWatch ETL pipeline: raw JSON extraction → Pandas transformation → validation →
              SQLite loading. ml/preprocess.py then selects the seven numeric features and the{" "}
              <span className="font-mono text-slate-200">v_rel</span> target.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-bold text-emerald-300"><Cpu className="h-4 w-4" /> Algorithms compared</p>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
              Four scikit-learn regressors were benchmarked under identical conditions:{" "}
              <span className="text-slate-200">Linear Regression</span> (a linear floor),{" "}
              <span className="text-slate-200">Decision Tree</span> (a single high-variance tree),{" "}
              <span className="text-slate-200">Random Forest</span> (bagged trees) and{" "}
              <span className="text-slate-200">Gradient Boosting</span> (boosted trees — the winner).
              Gradient Boosting was then tuned with GridSearchCV and kept as best_model.pkl.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-bold text-emerald-300"><Layers className="h-4 w-4" /> Scikit-learn Pipeline</p>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
              Every model is wrapped in a two-step sklearn Pipeline:{" "}
              <span className="font-mono text-slate-200">StandardScaler</span> →{" "}
              <span className="font-mono text-slate-200">model</span>. The scaler is fitted on the
              training split only and serialized inside the pipeline, so serving applies exactly the
              same transformation as training — no scaling drift between notebook and production.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-bold text-emerald-300"><GitBranch className="h-4 w-4" /> Chronological train/test split &amp; CV</p>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
              ml/splits.py groups records by calendar date and gives the{" "}
              <span className="text-slate-200">last 20% of approach dates</span> to the test set (80/20),
              with cross-validation folds that are also date-grouped expanding windows. No same-day
              record can appear on both sides of a boundary — leakage-free time-based evaluation.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-bold text-emerald-300"><Save className="h-4 w-4" /> Model serialization</p>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
              Trained pipelines are persisted with <span className="font-mono text-slate-200">joblib</span>{" "}
              into ml/models/ (linear_regression.pkl, decision_tree.pkl, random_forest.pkl,
              gradient_boosting.pkl and the tuned best_model.pkl). The inference service loads the
              pickle once at startup — requests never trigger training.
            </p>
          </div>
          <div className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
            <p className="flex items-center gap-2 text-[12.5px] font-bold text-emerald-300"><Cloud className="h-4 w-4" /> Serving architecture</p>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-400">
              A separate <span className="font-mono text-slate-200">FastAPI</span> service
              (ml_service/) exposes GET <span className="font-mono text-slate-200">/health</span> and
              POST <span className="font-mono text-slate-200">/predict</span>. The Next.js dashboard
              talks to it through a thin proxy route whose target URL comes from the{" "}
              <span className="font-mono text-slate-200">ML_API_URL</span> environment variable — no
              credentials or internal URLs are shipped to the browser.
            </p>
          </div>
        </div>
      </Panel>

      <Panel
        title="Limitations of the Current Model"
        description="What this model can and cannot do — stated plainly."
        icon={CircleAlert}
        accent="amber"
      >
        <ul className="space-y-3 text-[12.5px] leading-relaxed text-slate-300">
          <li className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
            <span className="font-semibold text-amber-300">Weak explanatory power.</span> The tuned
            model reaches R² ≈ {tuned ? fmt(tuned.r2, 4) : "0.14"} on held-out data — the seven features
            capture only a small fraction of velocity variance. Relative velocity is mostly determined
            by each object&apos;s orbit, which is not part of the feature set.
          </li>
          <li className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
            <span className="font-semibold text-amber-300">Compressed predictions.</span> The residual
            and scatter diagnostics show the model regressing toward the mean: fast and slow outliers
            are systematically under- and over-estimated.
          </li>
          <li className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
            <span className="font-semibold text-amber-300">Narrow temporal and physical scope.</span>{" "}
            Training data covers 2024–2025 approaches within 0.05 AU with {reports?.dataset.rows.toLocaleString("en-US") ?? "3,457"}{" "}
            records. Inputs outside the trained ranges (dist &gt; 0.05 AU, years far beyond 2025) are
            extrapolations.
          </li>
          <li className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
            <span className="font-semibold text-amber-300">Not a hazard tool.</span> This is a
            historical data-science exercise on public catalog data. It is not live tracking, not
            orbit propagation and not a collision-risk assessment of any kind.
          </li>
          <li className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
            <span className="font-semibold text-amber-300">Dataset vintage.</span> The ML artifacts were
            trained on the {reports?.dataset.rows.toLocaleString("en-US") ?? "3,457"}-record extraction;
            the ETL dashboard now carries 3,461 records. Retraining on the refreshed dataset is a
            straightforward re-run of ml/train.py and ml/tune.py, deliberately not done automatically to
            preserve the documented, reproducible results.
          </li>
        </ul>
      </Panel>
    </div>
  );
}
