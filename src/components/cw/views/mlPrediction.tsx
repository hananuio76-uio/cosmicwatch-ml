"use client";

import { useState } from "react";
import { FlaskConical, Loader2, CircleCheck, CircleAlert, Rocket } from "lucide-react";
import { useMlReports } from "../ml/useMlReports";
import { Panel, StatTile, SkeletonPanel } from "../ui";
import { fmt } from "@/lib/cw/stats";

interface FormState {
  dist: string;
  dist_min: string;
  dist_max: string;
  h: string;
  year: string;
  month: string;
  day: string;
}

const EMPTY: FormState = { dist: "", dist_min: "", dist_max: "", h: "", year: "", month: "", day: "" };

const EXAMPLE: FormState = {
  dist: "0.0204",
  dist_min: "0.0199",
  dist_max: "0.0209",
  h: "26.3",
  year: "2025",
  month: "6",
  day: "15",
};

interface PredictResult {
  predicted_v_rel: number;
  model: string;
  features_used: Record<string, number>;
}

function validate(form: FormState): string | null {
  const dist = Number(form.dist);
  const dmin = Number(form.dist_min);
  const dmax = Number(form.dist_max);
  const h = Number(form.h);
  const year = Number(form.year);
  const month = Number(form.month);
  const day = Number(form.day);
  if (!form.dist || !form.dist_min || !form.dist_max || !form.h || !form.year || !form.month || !form.day)
    return "All seven fields are required.";
  for (const [k, v] of Object.entries({ dist, dmin, dmax, h })) {
    if (!Number.isFinite(v)) return `${k} must be a number.`;
  }
  if (dist <= 0 || dist > 0.05) return "dist must be within the trained range: > 0 and ≤ 0.05 AU (the 0.05 AU close-approach window).";
  if (dmin <= 0 || dmax <= 0) return "dist_min and dist_max must be positive.";
  if (dmin > dist || dist > dmax) return "The bounds must satisfy dist_min ≤ dist ≤ dist_max.";
  if (h < 0 || h > 40) return "h (absolute magnitude) must be between 0 and 40.";
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return "year must be a valid calendar year.";
  if (!Number.isInteger(month) || month < 1 || month > 12) return "month must be 1–12.";
  if (!Number.isInteger(day) || day < 1 || day > 31) return "day must be 1–31.";
  return null;
}

export function MlPredictionView() {
  const { reports, loading: reportsLoading } = useMlReports();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [result, setResult] = useState<PredictResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serviceError, setServiceError] = useState<string | null>(null);

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const stats = reports?.dataset.featureStats;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setServiceError(null);
    const invalid = validate(form);
    if (invalid) {
      setErrorMsg(invalid);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/ml/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dist: Number(form.dist),
          dist_min: Number(form.dist_min),
          dist_max: Number(form.dist_max),
          h: Number(form.h),
          year: Number(form.year),
          month: Number(form.month),
          day: Number(form.day),
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        const detail = Array.isArray(payload?.detail)
          ? payload.detail.map((d: { msg: string }) => d.msg).join("; ")
          : typeof payload?.detail === "string"
          ? payload.detail
          : payload?.error;
        throw new Error(detail || `Prediction request failed (${res.status}).`);
      }
      setResult(payload as PredictResult);
    } catch (err) {
      setResult(null);
      setServiceError(err instanceof Error ? err.message : "Prediction failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (reportsLoading) return <SkeletonPanel className="h-96" />;

  const inputCls =
    "w-full rounded-lg border border-slate-700/50 bg-slate-900/60 px-3 py-2 font-mono text-[13px] text-slate-100 outline-none transition focus:border-emerald-400/50 focus:ring-1 focus:ring-emerald-400/30";
  const hintCls = "mt-1 text-[10px] text-slate-500";

  return (
    <div className="space-y-4">
      <Panel
        title="Prediction Lab"
        description="Submit a close-approach scenario; the saved Tuned Gradient Boosting model (best_model.pkl), served by the Python FastAPI inference service, returns the predicted relative velocity. The model is never retrained or reimplemented in the browser."
        icon={FlaskConical}
        accent="emerald"
        glow
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <form onSubmit={submit} className="lg:col-span-3">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="pl-dist">Distance (AU)</label>
                <input id="pl-dist" className={inputCls} value={form.dist} onChange={set("dist")} placeholder="0.0204" inputMode="decimal" />
                {stats && <p className={hintCls}>trained range {fmt(stats.dist.min, 6)} – {fmt(stats.dist.max, 6)} AU</p>}
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="pl-dmin">Minimum distance (AU)</label>
                <input id="pl-dmin" className={inputCls} value={form.dist_min} onChange={set("dist_min")} placeholder="0.0199" inputMode="decimal" />
                {stats && <p className={hintCls}>≤ dist</p>}
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="pl-dmax">Maximum distance (AU)</label>
                <input id="pl-dmax" className={inputCls} value={form.dist_max} onChange={set("dist_max")} placeholder="0.0209" inputMode="decimal" />
                {stats && <p className={hintCls}>≥ dist</p>}
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="pl-h">Absolute magnitude H</label>
                <input id="pl-h" className={inputCls} value={form.h} onChange={set("h")} placeholder="26.3" inputMode="decimal" />
                {stats && <p className={hintCls}>trained range {fmt(stats.h.min, 2)} – {fmt(stats.h.max, 2)} mag</p>}
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="pl-year">Approach year</label>
                <input id="pl-year" className={inputCls} value={form.year} onChange={set("year")} placeholder="2025" inputMode="numeric" />
                {stats && <p className={hintCls}>trained range {stats.year.min} – {stats.year.max}</p>}
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="pl-month">Approach month</label>
                <input id="pl-month" className={inputCls} value={form.month} onChange={set("month")} placeholder="6" inputMode="numeric" />
                <p className={hintCls}>1 – 12</p>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="pl-day">Approach day</label>
                <input id="pl-day" className={inputCls} value={form.day} onChange={set("day")} placeholder="15" inputMode="numeric" />
                <p className={hintCls}>1 – 31</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-400/15 px-5 py-2.5 text-[13px] font-bold text-emerald-200 transition hover:bg-emerald-400/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
                {submitting ? "Running inference…" : "Predict velocity"}
              </button>
              <button
                type="button"
                onClick={() => { setForm(EXAMPLE); setErrorMsg(null); setServiceError(null); setResult(null); }}
                className="rounded-lg border border-slate-700/50 px-4 py-2.5 text-[12.5px] font-medium text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
              >
                Load example values
              </button>
              <button
                type="button"
                onClick={() => { setForm(EMPTY); setErrorMsg(null); setServiceError(null); setResult(null); }}
                className="rounded-lg px-3 py-2.5 text-[12.5px] text-slate-500 transition hover:text-slate-300"
              >
                Clear
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-400/30 bg-rose-400/10 p-3 text-[12.5px] text-rose-200">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            {serviceError && (
              <div className="mt-4 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-[12.5px] leading-relaxed text-amber-200">
                <p className="flex items-start gap-2">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{serviceError}</span>
                </p>
              </div>
            )}
          </form>

          <div className="lg:col-span-2">
            <div className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-5">
              {result ? (
                <div>
                  <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-300">
                    <CircleCheck className="h-4 w-4" /> Prediction complete
                  </p>
                  <p className="mt-3 font-display text-4xl font-bold tabular text-emerald-300">
                    {fmt(result.predicted_v_rel, 4)}
                    <span className="ml-2 text-base font-medium text-slate-400">km/s</span>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">predicted relative velocity · {result.model}</p>
                  <div className="mt-4 space-y-1.5 border-t border-slate-700/40 pt-4">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">Submitted values</p>
                    {Object.entries(result.features_used).map(([k, v]) => (
                      <p key={k} className="flex justify-between font-mono text-[12px] text-slate-300">
                        <span className="text-slate-400">{k}</span>
                        <span className="tabular">{v}</span>
                      </p>
                    ))}
                  </div>
                </div>
              ) : submitting ? (
                <div className="flex h-full min-h-48 items-center justify-center">
                  <div className="text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-300" />
                    <p className="mt-3 text-[12.5px] text-slate-400">Sending the scenario to the inference service…</p>
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-48 flex-col justify-center text-center">
                  <FlaskConical className="mx-auto h-8 w-8 text-slate-600" />
                  <p className="mt-3 text-[13px] font-medium text-slate-300">No prediction yet</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-slate-500">
                    Fill in the seven features and run inference. Use “Load example values” for a
                    realistic scenario drawn from the dataset averages.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 rounded-lg border border-amber-400/25 bg-amber-400/5 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-amber-300">Interpret this carefully</p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-amber-200/80">
                The output is a statistical estimate from a model whose R² is only{" "}
                {reports ? fmt(reports.evaluation.find((e) => e.model.startsWith("Tuned"))!.r2, 4) : "0.14"} —
                it is <span className="font-semibold">not</span> an orbital-dynamics simulation and{" "}
                <span className="font-semibold">not</span> a hazard assessment. Values far outside the
                trained ranges are extrapolations and can be badly wrong.
              </p>
            </div>
          </div>
        </div>
      </Panel>

      {reports && (
        <Panel title="How the request flows" description="Architecture of an inference call — the browser never runs the model." icon={FlaskConical} accent="emerald">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <StatTile label="1 · Browser" value="POST /api/ml/predict" sub="validated form data" accent="emerald" />
            <StatTile label="2 · Next.js proxy" value="ML_API_URL" sub="server-side environment variable" accent="lime" />
            <StatTile label="3 · FastAPI service" value="POST /predict" sub="Pydantic validation, exact feature order" accent="amber" />
            <StatTile label="4 · Model" value="best_model.pkl" sub="loaded once at service startup" accent="emerald" />
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">
            The Python service (ml_service/) loads the serialized sklearn pipeline once at startup and
            answers each request with a single <span className="text-slate-200">model.predict()</span> on a
            DataFrame whose columns match the training order exactly: dist, dist_min, dist_max, h,
            year, month, day.
          </p>
        </Panel>
      )}
    </div>
  );
}
