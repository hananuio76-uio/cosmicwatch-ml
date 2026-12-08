import path from "path";
import fs from "fs";
import type { AsteroidRecord, DatasetResponse } from "./types";

let cached: DatasetResponse | null = null;

function num(v: unknown): number | null {
  if (v == null || v === "" || v === "NaN") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Fallback: parse data/processed CSV when the SQLite file is unavailable. */
function readCsvFallback(): AsteroidRecord[] {
  const csvPath = path.join(process.cwd(), "db", "asteroids_clean.csv");
  const text = fs.readFileSync(csvPath, "utf-8");
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const headers = lines[0].split(",");
  const idx = (name: string) => headers.indexOf(name);
  return lines.slice(1).map((line) => {
    // fields contain no embedded commas except quoted fullname
    const cols: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === "," && !inQuotes) {
        cols.push(cur);
        cur = "";
      } else cur += ch;
    }
    cols.push(cur);
    const get = (name: string) => cols[idx(name)]?.trim() ?? "";
    return {
      des: get("des"),
      orbit_id: Number(get("orbit_id")) || 0,
      jd: Number(get("jd")) || 0,
      cd: get("cd"),
      dist: Number(get("dist")) || 0,
      dist_min: num(get("dist_min")),
      dist_max: num(get("dist_max")),
      v_rel: Number(get("v_rel")) || 0,
      v_inf: num(get("v_inf")),
      t_sigma_f: get("t_sigma_f") || null,
      h: num(get("h")),
      diameter: num(get("diameter")),
      diameter_sigma: num(get("diameter_sigma")),
      fullname: get("fullname"),
      // Prefer an explicit year column if present, otherwise derive it from
      // cd (same rule as the pipeline's transformation step).
      year: num(get("year")) ?? num(get("cd").slice(0, 4)),
    } satisfies AsteroidRecord;
  });
}

async function readDb(): Promise<DatasetResponse> {
  const dbPath = path.join(process.cwd(), "db", "cosmicwatch.db");

  let records: AsteroidRecord[];
  if (fs.existsSync(dbPath)) {
    try {
      // Dynamic import so the build never crashes if the native module
      // is unavailable (e.g. on serverless build environments).
      const Database = (await import("better-sqlite3")).default;
      const db = new Database(dbPath, { readonly: true });
      const rows = db
        .prepare(
          `SELECT des, orbit_id, jd, cd, dist, dist_min, dist_max,
                  v_rel, v_inf, t_sigma_f, h, diameter, diameter_sigma, fullname
           FROM asteroid_approaches
           ORDER BY cd ASC`
        )
        .all() as Record<string, unknown>[];
      db.close();

      records = rows.map((r) => ({
        des: String(r.des).trim(),
        orbit_id: Number(r.orbit_id),
        jd: Number(r.jd),
        cd: String(r.cd),
        dist: Number(r.dist),
        dist_min: r.dist_min == null ? null : Number(r.dist_min),
        dist_max: r.dist_max == null ? null : Number(r.dist_max),
        v_rel: Number(r.v_rel),
        v_inf: r.v_inf == null ? null : Number(r.v_inf),
        t_sigma_f: r.t_sigma_f == null ? null : String(r.t_sigma_f),
        h: r.h == null ? null : Number(r.h),
        diameter: r.diameter == null ? null : Number(r.diameter),
        diameter_sigma: r.diameter_sigma == null ? null : Number(r.diameter_sigma),
        fullname: String(r.fullname).trim(),
        // The SQLite table keeps its original 14-column structure (no year
        // column); year is derived from cd exactly like the pipeline does.
        year: num(String(r.cd).slice(0, 4)),
      }));
    } catch (err) {
      console.warn("SQLite load failed, falling back to CSV:", err);
      records = readCsvFallback();
    }
  } else if (fs.existsSync(path.join(process.cwd(), "db", "asteroids_clean.csv"))) {
    records = readCsvFallback();
  } else {
    throw new Error(
      "No data source found: expected db/cosmicwatch.db or db/asteroids_clean.csv."
    );
  }

  const years = records.map((r) => Number(r.cd.slice(0, 4)));

  return {
    records,
    meta: {
      total: records.length,
      yearMin: Math.min(...years),
      yearMax: Math.max(...years),
      source: "NASA/JPL SBDB Close-Approach Data API (cad.api)",
    },
  };
}

export async function getDataset(): Promise<DatasetResponse> {
  if (!cached) {
    cached = await readDb();
  }
  return cached;
}
