"use client";

import { useMemo } from "react";
import {
  ShieldCheck,
  CircleAlert,
  CircleCheck,
  Database,
  BookMarked,
} from "lucide-react";
import { useCosmicWatch } from "../store";
import { Panel, StatTile } from "../ui";
import { MissingValueBars } from "../charts";
import { fmt, countDuplicateGroups, yearOf } from "@/lib/cw/stats";

const COLUMNS: {
  name: string;
  type: string;
  unit: string;
  description: string;
}[] = [
  { name: "des", type: "text", unit: "—", description: "Primary asteroid designation (provisional or numbered)." },
  { name: "orbit_id", type: "integer", unit: "—", description: "Orbit-solution identifier referenced by JPL for this approach." },
  { name: "jd", type: "float", unit: "days", description: "Julian date of the close approach (TDB time scale)." },
  { name: "cd", type: "datetime", unit: "UTC", description: "Calendar date and time of the closest approach." },
  { name: "dist", type: "float", unit: "AU", description: "Distance between Earth and the asteroid at closest approach." },
  { name: "dist_min", type: "float", unit: "AU", description: "Lower bound (3σ) of the close-approach distance." },
  { name: "dist_max", type: "float", unit: "AU", description: "Upper bound (3σ) of the close-approach distance." },
  { name: "v_rel", type: "float", unit: "km/s", description: "Velocity of the asteroid relative to Earth at closest approach." },
  { name: "v_inf", type: "float", unit: "km/s", description: "Velocity relative to a massless Earth before being deflected (hyperbolic excess velocity)." },
  { name: "t_sigma_f", type: "text", unit: "time", description: "Estimated 3σ uncertainty in the close-approach time (e.g. “< 00:01”, “1 19:59”)." },
  { name: "h", type: "float", unit: "mag", description: "Absolute magnitude — a proxy for the object's size (smaller H = larger object)." },
  { name: "diameter", type: "float", unit: "km", description: "Estimated body diameter, when a published measurement exists (from selected sources)." },
  { name: "diameter_sigma", type: "float", unit: "km", description: "1σ uncertainty of the diameter estimate, where available." },
  { name: "fullname", type: "text", unit: "—", description: "Full JPL designation/name of the object." },
  { name: "year", type: "integer", unit: "year", description: "Calendar year derived from cd during transformation (added by the improved pipeline)." },
];

export function QualityView() {
  const { records } = useCosmicWatch();

  const stats = useMemo(() => {
    const total = records.length;
    const missing = (sel: (r: (typeof records)[number]) => boolean) =>
      records.filter(sel).length;

    const missingDiameter = missing((r) => r.diameter == null);
    const missingDiameterSigma = missing((r) => r.diameter_sigma == null);
    const missingVInf = missing((r) => r.v_inf == null);
    const missingH = missing((r) => r.h == null);
    const missingDistMin = missing((r) => r.dist_min == null);
    const missingDistMax = missing((r) => r.dist_max == null);

    const duplicates = countDuplicateGroups(records);

    const invalidEssential = missing(
      (r) =>
        !r.des ||
        Number.isNaN(new Date(r.cd.replace(" ", "T") + "Z").getTime()) ||
        yearOf(r.cd) < 2024 ||
        yearOf(r.cd) > 2025 ||
        !Number.isFinite(r.dist) ||
        r.dist <= 0 ||
        !Number.isFinite(r.v_rel) ||
        r.v_rel <= 0
    );

    // individual rule counters (computed, not assumed) for the validation list
    const invalidDes = missing((r) => !r.des);
    const invalidDate = missing(
      (r) =>
        Number.isNaN(new Date(r.cd.replace(" ", "T") + "Z").getTime()) ||
        yearOf(r.cd) < 2024 ||
        yearOf(r.cd) > 2025
    );
    const invalidDist = missing((r) => !Number.isFinite(r.dist) || r.dist <= 0);
    const invalidVRel = missing((r) => !Number.isFinite(r.v_rel) || r.v_rel <= 0);

    const invalidDistanceRange = missing(
      (r) =>
        r.dist_min == null ||
        r.dist_max == null ||
        r.dist_min <= 0 ||
        r.dist_max <= 0 ||
        r.dist_min > r.dist ||
        r.dist > r.dist_max
    );

    const invalidH = missing((r) => r.h != null && r.h <= 0);
    const invalidVInf = missing((r) => r.v_inf != null && r.v_inf <= 0);
    const invalidDiameter = missing((r) => r.diameter != null && r.diameter <= 0);

    const columnInfo = COLUMNS.map((c) => {
      const nulls = missing((r) => {
        const v = r[c.name as keyof (typeof records)[number]];
        return v == null || v === "";
      });
      const nonNull = total - nulls;
      const exampleRow = records.find((r) => {
        const v = r[c.name as keyof (typeof records)[number]];
        return v != null && v !== "";
      });
      const example = exampleRow
        ? String(exampleRow[c.name as keyof (typeof records)[number]])
        : "—";
      return { ...c, nonNull, nulls, example };
    });

    // field completeness across every column of the table (real counts)
    const FIELDS: { name: string; isNull: (r: (typeof records)[number]) => boolean }[] = [
      { name: "des", isNull: (r) => !r.des },
      { name: "orbit_id", isNull: (r) => r.orbit_id == null },
      { name: "jd", isNull: (r) => r.jd == null },
      { name: "cd", isNull: (r) => !r.cd },
      { name: "dist", isNull: (r) => r.dist == null },
      { name: "dist_min", isNull: (r) => r.dist_min == null },
      { name: "dist_max", isNull: (r) => r.dist_max == null },
      { name: "v_rel", isNull: (r) => r.v_rel == null },
      { name: "v_inf", isNull: (r) => r.v_inf == null },
      { name: "t_sigma_f", isNull: (r) => r.t_sigma_f == null },
      { name: "h", isNull: (r) => r.h == null },
      { name: "diameter", isNull: (r) => r.diameter == null },
      { name: "diameter_sigma", isNull: (r) => r.diameter_sigma == null },
      { name: "fullname", isNull: (r) => !r.fullname },
      { name: "year", isNull: (r) => r.year == null },
    ];
    let cells = 0;
    let filled = 0;
    for (const f of FIELDS) {
      for (const r of records) {
        cells += 1;
        if (!f.isNull(r)) filled += 1;
      }
    }
    const completeness = cells > 0 ? filled / cells : 0;
    const totalMissing = cells - filled;

    return {
      total,
      completeness,
      totalMissing,
      duplicates,
      invalidEssential,
      invalidDes,
      invalidDate,
      invalidDist,
      invalidVRel,
      invalidDistanceRange,
      invalidH,
      invalidVInf,
      invalidDiameter,
      missingDiameter,
      missingDiameterSigma,
      missingVInf,
      missingH,
      missingDistMin,
      missingDistMax,
      availableDiameter: total - missingDiameter,
      availableDiameterSigma: total - missingDiameterSigma,
      columnInfo,
    };
  }, [records]);

  const validations: { label: string; passed: boolean; detail: string }[] = [
    { label: "No duplicate approach records", passed: stats.duplicates === 0, detail: `${stats.duplicates} duplicate (des, cd, dist, v_rel) groups found — verified in SQL after loading.` },
    { label: "All designations present and non-empty", passed: stats.invalidDes === 0, detail: `${stats.invalidDes} records with a missing or empty primary designation.` },
    { label: "All close-approach dates parse and fall within 2024–2025", passed: stats.invalidDate === 0, detail: `${stats.invalidDate} records with unparseable dates or dates outside the 2024-01-01 → 2025-12-31 query window.` },
    { label: "All distances strictly positive", passed: stats.invalidDist === 0, detail: `${stats.invalidDist} records with dist ≤ 0 or non-numeric — the 0.05 AU window is enforced by the API query.` },
    { label: "All relative velocities strictly positive", passed: stats.invalidVRel === 0, detail: `${stats.invalidVRel} records with v_rel ≤ 0 or non-numeric.` },
    { label: "No invalid optional values (v_inf, H, diameter ≤ 0)", passed: stats.invalidVInf + stats.invalidH + stats.invalidDiameter === 0, detail: "Optional fields with impossible values would be set to NULL during transformation." },
    { label: "Distance bounds consistent (dist_min ≤ dist ≤ dist_max)", passed: stats.invalidDistanceRange === 0, detail: `${stats.invalidDistanceRange} records violate the bound ordering — inconsistent bounds would be nulled during transformation.` },
  ];

  return (
    <div className="cw-fade-up space-y-4">
      {/* Data completeness donut + missing-value summary */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel
          title="Data Completeness"
          description="Share of non-null cells across all fields — 14 table columns plus the year derived from cd during transformation."
          icon={ShieldCheck}
          accent="emerald"
          className="lg:col-span-1"
        >
          <CompletenessDonut value={stats.completeness} />
        </Panel>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-2">
          <StatTile label="Total records" value={stats.total.toLocaleString("en-US")} sub="asteroid_approaches table" accent="emerald" />
          <StatTile label="Missing values" value={stats.totalMissing.toLocaleString("en-US")} sub={`(${fmt(stats.totalMissing / (stats.total * 15 || 1) * 100, 2)}% of all cells)`} accent="amber" />
          <StatTile label="Duplicate records" value={stats.duplicates.toLocaleString("en-US")} sub="exact (des, cd, dist, v_rel) groups" accent="emerald" />
          <StatTile label="Validation rules passed" value={`${validations.filter((v) => v.passed).length}/${validations.length}`} sub="transform.py rule set" accent="emerald" />
        </div>
      </div>

      {/* Headline quality metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Invalid essential records" value={stats.invalidEssential.toLocaleString("en-US")} sub="des / cd / dist / v_rel all valid" accent="emerald" />
        <StatTile label="Missing diameter" value={stats.missingDiameter.toLocaleString("en-US")} sub="unavailable measurement — not zero" accent="amber" />
        <StatTile label="Available diameters" value={stats.availableDiameter.toLocaleString("en-US")} sub="published size estimates" accent="emerald" />
        <StatTile label="Available diameter σ" value={stats.availableDiameterSigma.toLocaleString("en-US")} sub="with uncertainty" accent="emerald" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Missing diameter σ" value={stats.missingDiameterSigma.toLocaleString("en-US")} sub="diameter uncertainty unavailable" accent="amber" />
        <StatTile label="Missing v_inf" value={stats.missingVInf.toLocaleString("en-US")} sub="hyperbolic excess velocity unavailable" accent="amber" />
        <StatTile label="Missing H magnitude" value={stats.missingH.toLocaleString("en-US")} sub="absolute magnitude unavailable" accent="amber" />
        <StatTile label="Missing dist bounds" value={(stats.missingDistMin + stats.missingDistMax).toLocaleString("en-US")} sub="3σ distance bounds unavailable" accent="amber" />
      </div>

      {/* Missing-value visualization */}
      <Panel
        title="Missing-Value Profile by Column"
        description="Share of missing (NULL) values per column across all records. High missingness in diameter fields reflects unavailable measurements, not data corruption."
        icon={CircleAlert}
        accent="amber"
      >
        <MissingValueBars
          data={stats.columnInfo.map((c) => ({
            column: c.name,
            missing: c.nulls,
            total: stats.total,
          }))}
        />
        <p className="mt-4 rounded-lg border border-slate-700/50 bg-slate-900/40 p-3.5 text-[12px] leading-relaxed text-slate-400">
          <span className="font-semibold text-lime-300">Important:</span> the{" "}
          {stats.missingDiameter.toLocaleString("en-US")} records without a diameter are{" "}
          <span className="text-slate-200">unavailable measurements</span> — most near-Earth
          asteroids are too small or too poorly observed for a published size estimate. They are{" "}
          <span className="text-slate-200">not zero-sized asteroids</span>. Throughout this
          dashboard missing diameters are displayed as “Not measured” and are excluded from size
          statistics; they are never replaced with zeros.
        </p>
      </Panel>

      {/* Validation results */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel
          title="Data Validation Results"
          description="Rule set implemented in transform.py and re-verified by load.py after SQLite loading."
          icon={ShieldCheck}
          accent="emerald"
        >
          <ul className="space-y-2.5">
            {validations.map((v) => (
              <li key={v.label} className="flex items-start gap-3 rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
                {v.passed ? (
                  <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                ) : (
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" />
                )}
                <div>
                  <p className="text-[12.5px] font-medium text-slate-200">{v.label}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{v.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-lg border border-amber-400/25 bg-amber-400/5 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-amber-300">
              Dataset provenance — documented claim, not an automated check
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-amber-200/80">
              All {stats.total.toLocaleString("en-US")} rows originate from the NASA/JPL CAD API
              batch extraction, where the collected record count was verified against the API&apos;s
              reported total before saving — nothing is synthesized. This is a statement about the
              extraction <span className="text-amber-100">process</span>: it cannot be established
              by inspecting the loaded rows alone, so it is deliberately kept out of the automated
              rule list above and the &quot;Validation rules passed&quot; count.
            </p>
          </div>
        </Panel>

        {/* Column information */}
        <Panel
          title="Column Information"
          description="Storage type, completeness and an example value for every column."
          icon={Database}
          accent="emerald"
          bodyClassName="px-0 pb-0 sm:px-0"
        >
          <div className="max-h-[430px] overflow-y-auto">
            <table className="cw-table w-full">
              <thead className="sticky top-0 bg-[#0a1020]">
                <tr>
                  <th>Column</th>
                  <th>Type</th>
                  <th className="text-right">Non-null</th>
                  <th className="text-right">Missing</th>
                  <th>Example</th>
                </tr>
              </thead>
              <tbody>
                {stats.columnInfo.map((c) => (
                  <tr key={c.name}>
                    <td className="font-mono font-semibold text-emerald-300">{c.name}</td>
                    <td className="text-slate-400">{c.type}</td>
                    <td className="text-right text-slate-200 tabular">{c.nonNull.toLocaleString("en-US")}</td>
                    <td className={`text-right tabular ${c.nulls > 0 ? "text-lime-300" : "text-slate-500"}`}>
                      {c.nulls.toLocaleString("en-US")}
                    </td>
                    <td className="max-w-40 truncate font-mono text-[11.5px] text-slate-500" title={c.example}>
                      {c.example}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      {/* Data dictionary */}
      <Panel
        title="Data Dictionary — asteroid_approaches"
        description="Every field in the SQLite table with its meaning and unit."
        icon={BookMarked}
        accent="emerald"
        bodyClassName="px-0 pb-0 sm:px-0"
      >
        <div className="overflow-x-auto">
          <table className="cw-table w-full">
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Unit</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {COLUMNS.map((c) => (
                <tr key={c.name}>
                  <td className="font-mono font-semibold text-lime-300">{c.name}</td>
                  <td className="text-slate-400">{c.type}</td>
                  <td className="text-slate-400">{c.unit}</td>
                  <td className="whitespace-normal text-slate-400">{c.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-800/70 p-5">
          <p className="text-[11.5px] leading-relaxed text-slate-500">
            Unit reference: 1 AU (astronomical unit) ≈ 149,597,870.7 km; 1 lunar distance (LD) ≈
            0.0025696 AU. Julian dates (jd) are continuous day counts used in orbital mechanics.
            Absolute magnitude H is dimensionless (mag) — for asteroids, a lower H generally implies
            a larger body. Mean diameter where available:{" "}
            <span className="font-semibold text-slate-300">
              {fmt(
                records.filter((r) => r.diameter != null).reduce((a, r) => a + (r.diameter ?? 0), 0) /
                  Math.max(records.filter((r) => r.diameter != null).length, 1),
                3
              )}{" "}
              km
            </span>{" "}
            across the {stats.availableDiameter} measured objects.
          </p>
        </div>
      </Panel>
    </div>
  );
}

/* ---------- completeness donut (pure SVG, no chart lib) ---------- */

function CompletenessDonut({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value * 100));
  const R = 52;
  const C = 2 * Math.PI * R;
  const filled = (pct / 100) * C;
  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <div className="relative">
        <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`Data completeness ${pct.toFixed(1)} percent`}>
          <circle cx="66" cy="66" r={R} fill="none" stroke="rgba(74,88,78,0.4)" strokeWidth="11" />
          <circle
            cx="66"
            cy="66"
            r={R}
            fill="none"
            stroke="#20c968"
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${C - filled}`}
            transform="rotate(-90 66 66)"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold text-slate-50 tabular">{pct.toFixed(1)}%</span>
          <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">complete</span>
        </div>
      </div>
      <p className="text-center text-[11px] leading-relaxed text-slate-500">
        Essential columns (designation, date, distance, velocity) are 100% populated;
        optional measurement fields account for the remainder.
      </p>
    </div>
  );
}
