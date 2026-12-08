/** Types shared between src/lib/cw/ml.ts (server) and the ML views (client). */
export interface ModelRow {
  model: string;
  mae: number;
  mse: number;
  rmse: number;
  r2: number;
}

export interface HyperRow {
  params: {
    learning_rate: number;
    max_depth: number;
    min_samples_leaf: number;
    min_samples_split: number;
    n_estimators: number;
  };
  mean_cv_rmse: number;
  std_cv_rmse: number;
  rank: number;
}

export interface FeatureStat {
  min: number;
  max: number;
  mean: number;
  median: number;
  missing: number;
}

export interface MLReports {
  dataset: {
    rows: number;
    featureCount: number;
    features: string[];
    target: string;
    missingTotal: number;
    featureStats: Record<string, FeatureStat>;
    preview: Record<string, number>[];
  };
  split: {
    method: string;
    testSize: number;
    nTrain: number;
    nTest: number;
    lastTrainDate: string;
    firstTestDate: string;
    recordsStraddling: number;
  };
  comparison: ModelRow[];
  evaluation: ModelRow[];
  hyper: {
    nCombos: number;
    nFolds: number;
    nFits: number;
    best: HyperRow;
    top10: HyperRow[];
    cvRmseMin: number;
    cvRmseMax: number;
  };
  predictions: {
    sample: { actual: number; baseline: number; tuned: number }[];
    residualsTuned: number[];
    residualMean: number;
    residualStd: number;
    nTest: number;
  };
  provenance: { note: string; datasetNote: string };
}
