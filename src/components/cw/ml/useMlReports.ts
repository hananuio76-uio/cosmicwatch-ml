"use client";

import { useEffect, useState } from "react";
import type { MLReports } from "@/lib/cw/mlTypes";

export interface MlReportsState {
  reports: MLReports | null;
  loading: boolean;
  error: string | null;
}

let cache: MLReports | null = null;
let inflight: Promise<MLReports> | null = null;

async function fetchReports(): Promise<MLReports> {
  if (cache) return cache;
  if (!inflight) {
    inflight = fetch("/api/ml/reports").then((res) => {
      if (!res.ok) throw new Error(`Reports API returned ${res.status}`);
      return res.json() as Promise<MLReports>;
    });
  }
  try {
    cache = await inflight;
    return cache;
  } finally {
    inflight = null;
  }
}

/** Loads the ML report data (from the real ml/ artifacts) once for all ML views. */
export function useMlReports(): MlReportsState {
  const [state, setState] = useState<MlReportsState>({
    reports: cache,
    loading: !cache,
    error: null,
  });

  useEffect(() => {
    if (cache) return;
    let alive = true;
    fetchReports()
      .then((reports) => alive && setState({ reports, loading: false, error: null }))
      .catch((err: Error) =>
        alive && setState({ reports: null, loading: false, error: err.message })
      );
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
