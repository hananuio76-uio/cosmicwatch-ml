"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AsteroidRecord, DatasetMeta, ViewId } from "@/lib/cw/types";

export interface ExplorerFilters {
  query: string;
  year: string; // "all" | "2024" | "2025"
  distMin: string;
  distMax: string;
  velMin: string;
  velMax: string;
  sortBy: "dist" | "v_rel" | "cd" | "h" | "des";
  sortDir: "asc" | "desc";
  page: number;
  pageSize: number;
}

export const defaultExplorerFilters: ExplorerFilters = {
  query: "",
  year: "all",
  distMin: "",
  distMax: "",
  velMin: "",
  velMax: "",
  sortBy: "dist",
  sortDir: "asc",
  page: 1,
  pageSize: 25,
};

interface CosmicWatchState {
  records: AsteroidRecord[];
  meta: DatasetMeta | null;
  loading: boolean;
  error: string | null;
  view: ViewId;
  setView: (v: ViewId) => void;
  explorer: ExplorerFilters;
  setExplorer: (f: Partial<ExplorerFilters>) => void;
  resetExplorer: () => void;
  searchAndGo: (q: string) => void;
  retry: () => void;
}

const CosmicWatchContext = createContext<CosmicWatchState | null>(null);

export function CosmicWatchProvider({
  children,
  initialData,
}: {
  children: React.ReactNode;
  /** Server-provided dataset — when present the client skips the /api/data fetch entirely. */
  initialData?: { records: AsteroidRecord[]; meta: DatasetMeta };
}) {
  const [records, setRecords] = useState<AsteroidRecord[]>(initialData?.records ?? []);
  const [meta, setMeta] = useState<DatasetMeta | null>(initialData?.meta ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [view, setViewState] = useState<ViewId>("overview");
  const [explorer, setExplorerState] = useState<ExplorerFilters>(defaultExplorerFilters);

  const setView = useCallback((v: ViewId) => {
    setViewState(v);
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }, []);

  const doFetch = useCallback(() => {
    fetch("/api/data")
      .then(async (res) => {
        if (!res.ok) throw new Error(`API responded with status ${res.status}`);
        return res.json();
      })
      .then((data: { records: AsteroidRecord[]; meta: DatasetMeta }) => {
        setRecords(data.records);
        setMeta(data.meta);
        setLoading(false);
      })
      .catch((err: unknown) => {
        console.error(err);
        setError("Could not load the asteroid dataset from the server.");
        setLoading(false);
      });
  }, []);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    doFetch();
  }, [doFetch]);

  useEffect(() => {
    if (initialData) return; // data already supplied by the server
    doFetch();
  }, [doFetch, initialData]);

  const setExplorer = useCallback((f: Partial<ExplorerFilters>) => {
    setExplorerState((prev) => ({ ...prev, ...f }));
  }, []);

  const resetExplorer = useCallback(() => {
    setExplorerState(defaultExplorerFilters);
  }, []);

  const searchAndGo = useCallback((q: string) => {
    setExplorerState((prev) => ({ ...prev, query: q, page: 1 }));
    setView("explorer");
  }, []);

  const value = useMemo(
    () => ({
      records,
      meta,
      loading,
      error,
      view,
      setView,
      explorer,
      setExplorer,
      resetExplorer,
      searchAndGo,
      retry,
    }),
    [records, meta, loading, error, view, explorer, setExplorer, resetExplorer, searchAndGo, retry]
  );

  return <CosmicWatchContext.Provider value={value}>{children}</CosmicWatchContext.Provider>;
}

export function useCosmicWatch() {
  const ctx = useContext(CosmicWatchContext);
  if (!ctx) throw new Error("useCosmicWatch must be used inside CosmicWatchProvider");
  return ctx;
}
