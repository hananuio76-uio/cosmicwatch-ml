"use client";

import { useMemo } from "react";
import {
  Rocket,
  Satellite,
  FileJson,
  Braces,
  Database,
  Table2,
  Sigma,
  LineChart,
  MonitorDot,
  TriangleAlert,
  CircleCheck,
} from "lucide-react";
import { useCosmicWatch } from "../store";
import { Panel } from "../ui";
import { fmt, fmtDate } from "@/lib/cw/stats";

const PIPELINE = [
  { icon: Satellite, label: "NASA/JPL CAD API", detail: "ssd-api.jpl.nasa.gov/cad.api · query window 2024-01-01 → 2025-12-31, body = Earth" },
  { icon: Braces, label: "Batch Extraction", detail: "Paginated requests, 500 records per batch, until all records are collected" },
  { icon: FileJson, label: "Raw JSON", detail: "data/raw/asteroids_raw.json — fields + data + API signature" },
  { icon: Table2, label: "Pandas Transformation", detail: "DataFrame construction, numeric coercion, datetime parsing (transform.py)" },
  { icon: Sigma, label: "Validation & Cleaning", detail: "Pandas rule set plus the Pydantic AsteroidRecord schema (validation.py), duplicate removal, essential-field enforcement" },
  { icon: Table2, label: "CSV Export", detail: "data/processed/asteroids_clean.csv — the processed dataset" },
  { icon: Database, label: "SQLite Load", detail: "data/database/cosmicwatch.db → asteroid_approaches table (load.py)" },
  { icon: Database, label: "SQL Analysis", detail: "Aggregations, duplicate checks and verification queries (query_database.py)" },
  { icon: LineChart, label: "EDA & Visualization", detail: "Pandas, Matplotlib & Seaborn exploration (eda.py)" },
  { icon: MonitorDot, label: "CosmicWatch Dashboard", detail: "This application — reads the SQLite database directly" },
];

export function AboutView() {
  const { records, meta } = useCosmicWatch();

  const extremes = useMemo(() => {
    const closest = [...records].sort((a, b) => a.dist - b.dist)[0];
    const fastest = [...records].sort((a, b) => b.v_rel - a.v_rel)[0];
    return { closest, fastest };
  }, [records]);

  return (
    <div className="cw-fade-up space-y-4">
      {/* Intro */}
      <Panel
        title="What is CosmicWatch?"
        description="A student-built ETL + EDA pipeline turned intelligence dashboard."
        icon={Rocket}
        accent="emerald"
        glow
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-3 text-[13px] leading-relaxed text-slate-300 lg:col-span-2">
            <p>
              CosmicWatch is an end-to-end data engineering and analysis project for{" "}
              <span className="font-semibold text-emerald-300">near-Earth asteroid close approaches</span>.
              It extracts every recorded close approach between a near-Earth object and Earth within
              0.05 AU for 2024–2025 from the{" "}
              <span className="font-semibold text-slate-100">NASA/JPL Small-Body Database (SBDB)
              Close-Approach Data API</span>, transforms and validates the records with Pandas and a
              Pydantic record schema, loads them into a SQLite database, analyzes them with SQL, and
              explores them with Matplotlib and Seaborn.
            </p>
            <p>
              This dashboard is the presentation layer: it reads the existing{" "}
              <span className="font-mono text-[12px] text-lime-300">asteroid_approaches</span>{" "}
              SQLite table directly — no ETL code was modified — and turns{" "}
              <span className="font-semibold tabular">
                {(meta?.total ?? records.length).toLocaleString("en-US")}
              </span>{" "}
              historical records into interactive analytics.
            </p>
            <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 p-3.5 text-[12px] leading-relaxed text-emerald-200/90">
              <span className="font-semibold">Dataset provenance:</span> {meta?.source ?? "NASA/JPL SBDB Close-Approach Data API"} ·
              period {meta?.yearMin ?? 2024}–{meta?.yearMax ?? 2025} ·{" "}
              {(meta?.total ?? records.length).toLocaleString("en-US")} records · closest:{" "}
              {extremes.closest ? `${extremes.closest.des} at ${fmt(extremes.closest.dist, 5)} AU (${fmtDate(extremes.closest.cd)})` : "—"} ·
              fastest: {extremes.fastest ? `${extremes.fastest.des} at ${fmt(extremes.fastest.v_rel, 3)} km/s` : "—"}
            </div>
          </div>

          {/* Historical vs real-time */}
          <div className="space-y-3">
            <div className="rounded-xl border border-lime-400/25 bg-lime-400/5 p-4">
              <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-lime-300">
                <TriangleAlert className="h-4 w-4" /> This is NOT live tracking
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-lime-200/70">
                All figures come from a fixed historical extraction of the CAD API (2024–2025).
                Nothing here updates in real time, predicts future approaches, or assesses impact
                risk.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 p-4">
              <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.1em] text-emerald-300">
                <CircleCheck className="h-4 w-4" /> What it IS
              </div>
              <p className="mt-2 text-[11.5px] leading-relaxed text-emerald-200/70">
                A rigorous retrospective analysis of verified JPL close-approach records — suitable
                for research, education and portfolio demonstration.
              </p>
            </div>
          </div>
        </div>
      </Panel>

      {/* Pipeline diagram */}
      <Panel
        title="ETL Pipeline Architecture"
        description="From the JPL API to this dashboard — the exact stages implemented by the existing Python project."
        icon={Satellite}
        accent="emerald"
      >
        <div className="py-2">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {PIPELINE.map((step, i) => (
              <div key={step.label} className="relative">
                <div className="h-full rounded-xl border border-slate-700/50 bg-slate-900/50 p-3.5 transition-colors hover:border-emerald-400/30">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-400/10">
                      <step.icon className="h-3.5 w-3.5 text-emerald-300" />
                    </span>
                    <span className="font-mono text-[10px] font-bold text-slate-600">
                      STEP {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <p className="mt-2 text-[12.5px] font-semibold text-slate-100">{step.label}</p>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">{step.detail}</p>
                </div>
                {i < PIPELINE.length - 1 && (
                  <span className="absolute -right-2.5 top-1/2 z-10 hidden -translate-y-1/2 font-mono text-sm text-emerald-400/60 xl:block">
                    →
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </Panel>

      {/* Stage details */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel
          title="1 — Extraction (extract.py · extract_all.py)"
          icon={Satellite}
          accent="emerald"
        >
          <ul className="space-y-2 text-[12.5px] leading-relaxed text-slate-400">
            <li>• Sends GET requests to the CAD API with <span className="font-mono text-[11.5px] text-slate-300">date-min, date-max, body=Earth, diameter=true, fullname=true, sort=date</span>.</li>
            <li>• Reads <span className="font-mono text-[11.5px] text-slate-300">total</span> from the first response and pages through with <span className="font-mono text-[11.5px] text-slate-300">limit-from</span> offsets, 500 records per batch.</li>
            <li>• Validates that collected count equals the API total before saving <span className="font-mono text-[11.5px] text-slate-300">asteroids_raw.json</span>.</li>
          </ul>
        </Panel>
        <Panel
          title="2 — Transformation & Validation (transform.py · validation.py)"
          icon={Sigma}
          accent="emerald"
        >
          <ul className="space-y-2 text-[12.5px] leading-relaxed text-slate-400">
            <li>• Builds a DataFrame and coerces 10 numeric columns; parses <span className="font-mono text-[11.5px] text-slate-300">cd</span> dates; drops exact duplicates.</li>
            <li>• Runs eight Pandas validation rules (designations, date window, positive dist/v_rel, distance-bound ordering, impossible optional values).</li>
            <li>• <span className="font-mono text-[11.5px] text-slate-300">validation.py</span> defines a Pydantic <span className="font-mono text-[11.5px] text-slate-300">AsteroidRecord</span> schema: required vs optional fields, positive-value constraints and a model-level distance-range check.</li>
            <li>• Removes only records invalid in essential fields; nulls impossible optional values instead of deleting history.</li>
          </ul>
        </Panel>
        <Panel
          title="3 — Loading & SQL Analysis (load.py · query_database.py)"
          icon={Database}
          accent="emerald"
        >
          <ul className="space-y-2 text-[12.5px] leading-relaxed text-slate-400">
            <li>• Loads the processed CSV into SQLite as <span className="font-mono text-[11.5px] text-slate-300">asteroid_approaches</span> with <span className="font-mono text-[11.5px] text-slate-300">if_exists=&quot;replace&quot;</span>.</li>
            <li>• Post-load verification: row count, column match, duplicate groups and missing essential values — all reported by the Data Quality page.</li>
            <li>• SQL aggregates (yearly counts, extremes, statistics) power the analytical checks used to build this dashboard.</li>
          </ul>
        </Panel>
        <Panel
          title="4 — EDA & Visualization (eda.py)"
          icon={LineChart}
          accent="amber"
        >
          <ul className="space-y-2 text-[12.5px] leading-relaxed text-slate-400">
            <li>• Exploratory analysis with Pandas, Matplotlib and Seaborn: yearly approach counts, distance and velocity distributions, distance-vs-velocity scatter, boxplots and a correlation heatmap.</li>
            <li>• Generated static figures that motivated the interactive equivalents in this dashboard.</li>
            <li>• Statistical conventions (median, IQR fences, Pearson r) are shared by the EDA scripts and the dashboard logic.</li>
          </ul>
        </Panel>
      </div>

      {/* Tech stack */}
      <Panel
        title="Technology Stack"
        icon={Rocket}
        accent="emerald"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { name: "Python", role: "ETL & EDA pipeline" },
            { name: "Pandas", role: "Transformation" },
            { name: "Pydantic", role: "Record schema validation" },
            { name: "SQLite", role: "Storage & SQL analysis" },
            { name: "Matplotlib / Seaborn", role: "Static EDA figures" },
            { name: "Next.js + TypeScript", role: "Dashboard application" },
            { name: "Recharts + Tailwind", role: "Interactive visualization" },
          ].map((t) => (
            <div key={t.name} className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-3.5 text-center">
              <p className="font-display text-[13px] font-semibold text-slate-100">{t.name}</p>
              <p className="mt-1 text-[10.5px] text-slate-500">{t.role}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
          The dashboard backend opens <span className="font-mono text-slate-400">data/database/cosmicwatch.db</span>{" "}
          read-only and serves the records to the browser; every KPI, chart and statistic on this
          site is computed from those actual records at runtime — nothing is hardcoded. If the
          processed CSV (<span className="font-mono text-slate-400">asteroids_clean.csv</span>) is present, it serves
          as a documented fallback source.
        </p>
      </Panel>
    </div>
  );
}
