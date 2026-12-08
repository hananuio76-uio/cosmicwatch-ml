export interface AsteroidRecord {
  des: string;
  orbit_id: number;
  jd: number;
  cd: string; // "2024-01-01 02:47:00"
  dist: number;
  dist_min: number | null;
  dist_max: number | null;
  v_rel: number;
  v_inf: number | null;
  t_sigma_f: string | null;
  h: number | null;
  diameter: number | null;
  diameter_sigma: number | null;
  fullname: string;
  /** Calendar year derived from cd by the Python pipeline */
  year: number | null;
}

export interface DatasetMeta {
  total: number;
  yearMin: number;
  yearMax: number;
  source: string;
}

export interface DatasetResponse {
  records: AsteroidRecord[];
  meta: DatasetMeta;
}

export type ViewId =
  | "overview"
  | "intel3d"
  | "distance"
  | "velocity"
  | "correlation"
  | "explorer"
  | "quality"
  | "about"
  | "mlOverview"
  | "mlDataset"
  | "mlComparison"
  | "mlTuning"
  | "mlEvaluation"
  | "mlPrediction"
  | "mlInfo";
