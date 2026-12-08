import type { AsteroidRecord } from "./types";

/* ---------- formatting ---------- */

export function fmt(n: number | null | undefined, digits = 4): string {
  if (n == null || Number.isNaN(n)) return "—";
  if (n !== 0 && Math.abs(n) < 1e-6) return n.toExponential(2);
  return n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtCompact(n: number): string {
  return n.toLocaleString("en-US");
}

export function fmtAU(n: number | null | undefined, digits = 5): string {
  if (n == null || Number.isNaN(n)) return "—";
  return `${fmt(n, digits)} AU`;
}

export function fmtKms(n: number | null | undefined, digits = 3): string {
  if (n == null || Number.isNaN(n)) return "—";
  return `${fmt(n, digits)} km/s`;
}

export function fmtDate(cd: string): string {
  // "2024-01-01 02:47:00" -> "01 Jan 2024, 02:47 UT"
  const d = new Date(cd.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return cd;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${pad(d.getUTCDate())} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UT`;
}

export function yearOf(cd: string): number {
  return Number(cd.slice(0, 4));
}

export function lunarDistance(au: number): number {
  return au / 0.002569555; // mean Earth–Moon distance in AU
}

export function fmtLunar(au: number): string {
  const ld = lunarDistance(au);
  return ld < 1 ? ld.toFixed(2) : ld.toFixed(1);
}

/* ---------- basic statistics ---------- */

export function mean(xs: number[]): number {
  if (!xs.length) return NaN;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function stdDev(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

export function median(sorted: number[]): number {
  if (!sorted.length) return NaN;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function pearson(pairs: [number, number][]): number {
  const n = pairs.length;
  if (n < 2) return NaN;
  let sx = 0, sy = 0;
  for (const [x, y] of pairs) { sx += x; sy += y; }
  const mx = sx / n, my = sy / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of pairs) {
    const dx = x - mx, dy = y - my;
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
  }
  const denom = Math.sqrt(sxx * syy);
  return denom === 0 ? NaN : sxy / denom;
}

/* ---------- histograms ---------- */

export interface Bin {
  label: string;
  from: number;
  to: number;
  count: number;
}

export function histogram(values: number[], bins: number): Bin[] {
  const clean = values.filter((v) => Number.isFinite(v));
  if (!clean.length) return [];
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const width = (max - min) / bins || 1;
  const out: Bin[] = [];
  for (let i = 0; i < bins; i++) {
    const from = min + i * width;
    const to = from + width;
    out.push({
      from,
      to,
      label: fmt(from, from < 0.01 ? 4 : 2),
      count: 0,
    });
  }
  for (const v of clean) {
    let idx = Math.floor((v - min) / width);
    if (idx >= bins) idx = bins - 1;
    out[idx].count++;
  }
  return out;
}

/* ---------- boxplot ---------- */

export interface BoxStats {
  label: string;
  n: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  whiskerLow: number;
  whiskerHigh: number;
  outliers: number[];
}

export function boxStats(label: string, values: number[]): BoxStats {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = quantile(sorted, 0.25);
  const medianV = median(sorted);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  const inliers = sorted.filter((v) => v >= lo && v <= hi);
  const outliers = sorted.filter((v) => v < lo || v > hi);
  return {
    label,
    n: sorted.length,
    min: sorted[0],
    q1,
    median: medianV,
    q3,
    max: sorted[sorted.length - 1],
    whiskerLow: inliers.length ? inliers[0] : sorted[0],
    whiskerHigh: inliers.length ? inliers[inliers.length - 1] : sorted[sorted.length - 1],
    outliers,
  };
}

/* ---------- duplicate detection (matches load.py verification) ---------- */

export function countDuplicateGroups(records: AsteroidRecord[]): number {
  const seen = new Map<string, number>();
  for (const r of records) {
    const key = `${r.des}|${r.cd}|${r.dist}|${r.v_rel}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  let groups = 0;
  for (const c of seen.values()) if (c > 1) groups++;
  return groups;
}

/* ---------- CSV export ---------- */

const CSV_HEADERS = [
  "des", "orbit_id", "jd", "cd", "dist", "dist_min", "dist_max",
  "v_rel", "v_inf", "t_sigma_f", "h", "diameter", "diameter_sigma", "fullname",
];

export function recordsToCsv(records: AsteroidRecord[]): string {
  const esc = (v: unknown) => {
    if (v == null) return "";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [CSV_HEADERS.join(",")];
  for (const r of records) {
    lines.push([
      esc(r.des), r.orbit_id, r.jd, esc(r.cd), r.dist,
      r.dist_min ?? "", r.dist_max ?? "", r.v_rel, r.v_inf ?? "",
      esc(r.t_sigma_f), r.h ?? "", r.diameter ?? "", r.diameter_sigma ?? "",
      esc(r.fullname),
    ].join(","));
  }
  return lines.join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
