import type { AsteroidRecord } from "./types";

/* ============================================================
   Scene data layer — maps REAL database records onto a
   SCHEMATIC 3D visualization.

   Scientific honesty rules baked in here:
   - Designations, dates, miss distances, velocities, H, diameters
     come straight from the asteroid_approaches dataset.
   - Orbit shapes/sizes are ILLUSTRATIVE: the real dataset has no
     orbital elements (a, e, i) and true distance scales would put
     every rock inside the Earth, so radii are compressed with a
     log scale and shapes are seeded deterministically per record.
   - Nothing here predicts impacts or real-time positions.
   ============================================================ */

export const AU_KM = 149_597_870.7;

/** Scene radius of the Earth (units). All orbit radii are relative to this. */
export const EARTH_R = 1;

export function auToKm(au: number): number {
  return au * AU_KM;
}

/**
 * Standard NEO size estimate from absolute magnitude H:
 *   D(km) = 1329 / sqrt(p) * 10^(-H/5)
 * Returns a range for assumed albedo 0.05–0.25 (the typical NEO spread),
 * in meters. Clearly an ESTIMATE — never presented as a measurement.
 */
export function estimateDiameterFromH(h: number): { minM: number; maxM: number } {
  const base = 1329 * Math.pow(10, -h / 5) * 1000; // meters at p=1
  return { minM: base / Math.sqrt(0.25), maxM: base / Math.sqrt(0.05) };
}

/* ---------- deterministic per-record pseudo-randomness ---------- */

function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- schematic orbit parameters ---------- */

export interface OrbitParams {
  a: number; // semi-major axis (scene units)
  b: number; // semi-minor axis (scene units)
  phi: number; // in-plane rotation (rad)
  inc: number; // inclination tilt (rad)
  phase: number; // starting angle (rad)
  omega: number; // angular speed (rad/s of sim time)
}

/** Compressed log scale: real miss distances span 4.4e-5 → 4.8e-2 AU. */
const DIST_MIN = 4.4e-5;
const DIST_MAX = 4.8e-2;

export function orbitRadiusForDist(distAu: number): number {
  const t = Math.min(1, Math.max(0, (Math.log10(distAu) - Math.log10(DIST_MIN)) / (Math.log10(DIST_MAX) - Math.log10(DIST_MIN))));
  return EARTH_R * (1.62 + 2.95 * t);
}

export function buildOrbitParams(rec: AsteroidRecord): OrbitParams {
  const rnd = mulberry32(hashString(`${rec.des}:${rec.orbit_id}`));
  const a = orbitRadiusForDist(rec.dist);
  const b = a * (0.78 + rnd() * 0.2);
  return {
    a,
    b,
    phi: rnd() * Math.PI * 2,
    inc: (rnd() - 0.5) * 0.5, // ±14° tilt
    phase: rnd() * Math.PI * 2,
    // faster asteroids visibly move faster — ties motion to real v_rel
    omega: 0.16 * (rec.v_rel / 12) * (rnd() > 0.5 ? 1 : -1),
  };
}

/** Position on the schematic orbit at parameter u (in-plane ellipse → tilted). */
export function orbitPoint(p: OrbitParams, u: number): [number, number, number] {
  const x0 = p.a * Math.cos(u);
  const z0 = p.b * Math.sin(u);
  // tilt around X axis
  const y1 = z0 * Math.sin(p.inc);
  const z1 = z0 * Math.cos(p.inc);
  // rotate around Y axis
  const x2 = x0 * Math.cos(p.phi) + z1 * Math.sin(p.phi);
  const z2 = -x0 * Math.sin(p.phi) + z1 * Math.cos(p.phi);
  return [x2, y1, z2];
}

/* ---------- visual size & palette ---------- */

/** Visual radius of the rock (scene units) from estimated real size in meters. */
export function visualRadius(diameterKm: number | null, h: number | null): number {
  let meters: number;
  if (diameterKm != null && diameterKm > 0) {
    meters = diameterKm * 1000;
  } else if (h != null) {
    const est = estimateDiameterFromH(h);
    meters = (est.minM + est.maxM) / 2;
  } else {
    meters = 8; // unknown — mid-small
  }
  const t = Math.min(1, Math.max(0, (Math.log10(Math.max(1, meters)) - 0.4) / 2.1));
  return 0.034 + 0.058 * t;
}

export type SceneAccent = "emerald" | "lime" | "mint";

export const ACCENT_HEX: Record<SceneAccent, string> = {
  emerald: "#20c968",
  lime: "#a3e635",
  mint: "#4ade80",
};

export const ROCK_TINTS = ["#a8a29e", "#9ca3af", "#b0a698", "#8f9aa8", "#a99d8f"];

/* ---------- scene asteroid model ---------- */

export interface SceneAsteroid {
  record: AsteroidRecord;
  orbit: OrbitParams;
  radius: number;
  accent: SceneAccent;
  rockColor: string;
  /** true when the record's diameter exists in the dataset (measured, not estimated) */
  measuredDiameter: boolean;
  label: string;
}

export function buildSceneAsteroid(record: AsteroidRecord, index: number): SceneAsteroid {
  const accents: SceneAccent[] = ["emerald", "lime", "mint"];
  const rnd = mulberry32(hashString(`rock:${record.des}:${record.orbit_id}`));
  return {
    record,
    orbit: buildOrbitParams(record),
    radius: visualRadius(record.diameter, record.h),
    accent: accents[index % 3],
    rockColor: ROCK_TINTS[Math.floor(rnd() * ROCK_TINTS.length)],
    measuredDiameter: record.diameter != null && record.diameter > 0,
    label: record.des,
  };
}

/**
 * Curated scene population: the N closest approaches (they are the most
 * interesting for a close-approach visualization) in a deterministic order.
 */
export function pickSceneRecords(records: AsteroidRecord[], n: number): AsteroidRecord[] {
  return [...records]
    .sort((x, y) => x.dist - y.dist)
    .slice(0, n);
}

/* ---------- formatting helpers for panels ---------- */

export function fmtNum(v: number, digits = 3): string {
  return v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtDiameter(sc: SceneAsteroid): { value: string; note: string } {
  if (sc.measuredDiameter && sc.record.diameter != null) {
    const km = sc.record.diameter;
    if (km < 1) return { value: `${fmtNum(km * 1000, 0)} m`, note: "Measured — from dataset" };
    return { value: `${fmtNum(km, 2)} km`, note: "Measured — from dataset" };
  }
  if (sc.record.h != null) {
    const est = estimateDiameterFromH(sc.record.h);
    const f = (m: number) => {
      if (m >= 1000) return `${fmtNum(m / 1000, 2)} km`;
      if (m >= 10) return `≈ ${fmtNum(m, 0)} m`;
      if (m >= 1) return `≈ ${fmtNum(m, 1)} m`;
      return `≈ ${fmtNum(m * 100, 0)} cm`;
    };
    return { value: `${f(est.minM)} – ${f(est.maxM)}`, note: "Estimated from H (albedo 0.05–0.25 assumed)" };
  }
  return { value: "Not available", note: "No diameter or H magnitude in dataset" };
}
