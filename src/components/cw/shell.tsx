"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Box,
  Ruler,
  Gauge,
  Network,
  Telescope,
  ShieldCheck,
  BookOpen,
  Orbit,
  Search,
  Menu,
  Database,
  CalendarRange,
  Satellite,
  BrainCircuit,
  Table2,
  BarChart3,
  SlidersHorizontal,
  LineChart,
  FlaskConical,
  Info,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCosmicWatch } from "./store";
import { HistoricalBadge } from "./ui";
import type { ViewId } from "@/lib/cw/types";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  id: ViewId;
  label: string;
  icon: LucideIcon;
  title: string;
  description: string;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    title: "Mission Overview",
    description:
      "High-level analytics of every recorded close approach between a near-Earth asteroid and Earth, 2024–2025.",
  },
  {
    id: "intel3d",
    label: "3D Intelligence",
    icon: Box,
    title: "3D Intelligence",
    description:
      "Interactive schematic 3D scene — rotating Earth, animated NEOs and selectable close-approach records.",
    badge: "NEW",
  },
  {
    id: "distance",
    label: "Distance Analysis",
    icon: Ruler,
    title: "Distance Analysis",
    description:
      "How close did each asteroid actually pass? Distribution, statistics, extremes and filtering — all in astronomical units (AU).",
  },
  {
    id: "velocity",
    label: "Velocity Analysis",
    icon: Gauge,
    title: "Velocity Analysis",
    description:
      "Relative velocity of close approaches in km/s, with yearly comparison, boxplot spread and IQR outlier detection.",
  },
  {
    id: "correlation",
    label: "Correlation Analysis",
    icon: Network,
    title: "Correlation Analysis",
    description:
      "Pearson correlation structure across orbital and physical parameters. Association only — no causal claims.",
  },
  {
    id: "explorer",
    label: "Asteroid Explorer",
    icon: Telescope,
    title: "Asteroid Explorer",
    description:
      "Search, filter, sort and inspect every close-approach record in the dataset. Export any filtered selection as CSV.",
  },
  {
    id: "quality",
    label: "Data Quality",
    icon: ShieldCheck,
    title: "Data Quality",
    description:
      "Validation results, missing-value profile and the full data dictionary for the asteroid_approaches table.",
  },
  {
    id: "about",
    label: "About Project",
    icon: BookOpen,
    title: "About the Project",
    description:
      "The CosmicWatch ETL pipeline: from the NASA/JPL Close-Approach Data API to SQLite, SQL analysis and this dashboard.",
  },
  {
    id: "mlOverview",
    label: "ML Overview",
    icon: BrainCircuit,
    title: "ML Overview",
    description:
      "The machine-learning pipeline at a glance: dataset, features, target and the honest headline metrics of the tuned model.",
  },
  {
    id: "mlDataset",
    label: "Dataset & Features",
    icon: Table2,
    title: "ML Dataset & Features",
    description:
      "The seven input features, the v_rel target, feature distributions and the chronological train/test split.",
  },
  {
    id: "mlComparison",
    label: "Model Comparison",
    icon: BarChart3,
    title: "Model Comparison",
    description:
      "All four baseline models side by side — MAE, MSE, RMSE and R² — from the real model_comparison.csv report.",
  },
  {
    id: "mlTuning",
    label: "Hyperparameter Tuning",
    icon: SlidersHorizontal,
    title: "Hyperparameter Tuning",
    description:
      "GridSearchCV over 108 parameter combinations with 5-fold cross-validation, and the winning configuration.",
  },
  {
    id: "mlEvaluation",
    label: "Model Evaluation",
    icon: LineChart,
    title: "Model Evaluation",
    description:
      "Actual vs predicted and residual diagnostics for the tuned model, plus the baseline-versus-tuned comparison.",
  },
  {
    id: "mlPrediction",
    label: "Prediction Lab",
    icon: FlaskConical,
    title: "Prediction Lab",
    description:
      "Interactive inference: submit an approach scenario and the saved Gradient Boosting model returns a predicted relative velocity.",
  },
  {
    id: "mlInfo",
    label: "Model Information",
    icon: Info,
    title: "About the ML Pipeline",
    description:
      "Dataset source, algorithms, scikit-learn Pipeline, GridSearchCV, chronological splitting, joblib serialization — and current limitations.",
  },
];

/* ---------- Logo ---------- */

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-400/10">
        <Orbit className="h-5 w-5 text-emerald-300" />
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(32,201,104,0.9)]" />
      </div>
      <div>
        <p className="font-display text-[15px] font-bold leading-tight tracking-[0.14em] text-slate-50">
          COSMIC<span className="text-emerald-300 text-glow-cyan">WATCH</span>
        </p>
        <p className="text-[9.5px] font-medium uppercase tracking-[0.18em] text-slate-500">
          NEO Intelligence System
        </p>
      </div>
    </div>
  );
}

/* ---------- Sidebar nav list — grouped, numbered, mission-control style ---------- */

const NAV_GROUPS: { label: string; ids: ViewId[] }[] = [
  { label: "Mission", ids: ["overview", "intel3d"] },
  { label: "Analytics", ids: ["distance", "velocity", "correlation"] },
  { label: "Data", ids: ["explorer", "quality", "about"] },
  {
    label: "ML Intelligence",
    ids: [
      "mlOverview",
      "mlDataset",
      "mlComparison",
      "mlTuning",
      "mlEvaluation",
      "mlPrediction",
      "mlInfo",
    ],
  },
];

const NAV_NUMBERS = new Map(
  NAV_GROUPS.flatMap((group) => group.ids).map((id, index) => [id, String(index + 1).padStart(2, "0")])
);

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { view, setView } = useCosmicWatch();
  return (
    <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="mb-4 last:mb-0">
          <p className="px-3 pb-1.5 text-[9px] font-bold uppercase tracking-[0.22em] text-slate-600">
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.ids.map((id) => {
              const item = NAV_ITEMS.find((n) => n.id === id);
              if (!item) return null;
              const active = view === id;
              const num = NAV_NUMBERS.get(id) ?? "";
              return (
                <button
                  key={id}
                  onClick={() => {
                    setView(id);
                    onNavigate?.();
                  }}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex w-full items-center gap-2.5 rounded-lg py-2.5 pl-3.5 pr-3 text-left text-[13px] font-medium transition-all duration-150",
                    active
                      ? "bg-[#20c968] font-semibold text-[#07130b] shadow-[0_4px_18px_-6px_rgba(32,201,104,0.55)]"
                      : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-200"
                  )}
                >
                  {/* active left indicator */}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-0 top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-full transition-all duration-200",
                      active
                        ? "bg-emerald-300 shadow-[0_0_8px_rgba(32,201,104,0.9)]"
                        : "bg-transparent group-hover:bg-slate-600/60"
                    )}
                  />
                  <span
                    className={cn(
                      "font-mono text-[9.5px] tabular",
                      active ? "text-[#07130b]/70" : "text-slate-600 group-hover:text-slate-500"
                    )}
                  >
                    {num}
                  </span>
                  <item.icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      active ? "text-[#07130b]" : "text-slate-500 group-hover:text-slate-300"
                    )}
                  />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && (
                    <span className="rounded-full border border-lime-400/45 bg-lime-400/15 px-1.5 py-px text-[8.5px] font-bold uppercase tracking-wider text-lime-300">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

/* ---------- Sidebar footer (data provenance) ---------- */

function SidebarFooter() {
  const { meta } = useCosmicWatch();
  return (
    <div className="border-t border-slate-800/70 p-4">
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-3.5">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
          <Satellite className="h-3.5 w-3.5 text-emerald-300" />
          Data source
        </div>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-500">
          NASA/JPL Close-Approach Data API
          <br />
          <span className="text-slate-600">ssd-api.jpl.nasa.gov/cad.api</span>
        </p>
        <div className="mt-3 space-y-1.5 text-[11px] text-slate-500">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <CalendarRange className="h-3 w-3 text-slate-600" /> Dataset period
            </span>
            <span className="font-medium text-slate-300 tabular">
              {meta ? `${meta.yearMin}–${meta.yearMax}` : "2024–2025"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Database className="h-3 w-3 text-slate-600" /> Records
            </span>
            <span className="font-medium text-slate-300 tabular">
              {meta ? meta.total.toLocaleString("en-US") : "…"}
            </span>
          </div>
        </div>
        <HistoricalBadge className="mt-3 w-full justify-center" />
      </div>
    </div>
  );
}

/* ---------- Sidebar (desktop) ---------- */

function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800/70 bg-[#050814] lg:flex">
      <div className="relative border-b border-slate-800/70 px-5 py-5">
        <Logo />
        <div className="pointer-events-none absolute -bottom-px left-5 right-5 h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent" aria-hidden />
      </div>
      <NavList />
      <SidebarFooter />
    </aside>
  );
}

/* ---------- Header ---------- */

function Header() {
  const { view, meta, searchAndGo } = useCosmicWatch();
  const [query, setQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const item = NAV_ITEMS.find((n) => n.id === view) ?? NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-20 border-b border-slate-800/70 bg-[#04060d]/95">
      <div className="flex items-center gap-3 px-4 py-3.5 sm:px-6">
        {/* Mobile menu */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-slate-400 hover:text-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 border-slate-800 bg-[#060a16] p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex h-full flex-col">
              <div className="border-b border-slate-800/70 px-5 py-5">
                <Logo />
              </div>
              <NavList onNavigate={() => setMobileOpen(false)} />
              <SidebarFooter />
            </div>
          </SheetContent>
        </Sheet>

        <div className="min-w-0 flex-1">
          <h1 className="text-cosmic-gradient truncate font-display text-base font-bold tracking-wide sm:text-lg">
            {item.title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 md:block">{item.description}</p>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-2.5 py-1.5 2xl:flex">
            <span className="cw-pulse h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
            <span className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-emerald-300/90">
              Systems nominal
            </span>
          </div>
          <div className="hidden items-center gap-2 rounded-lg border border-slate-700/50 bg-slate-900/60 px-3 py-1.5 xl:flex">
            <CalendarRange className="h-3.5 w-3.5 text-emerald-300/80" />
            <span className="text-[11px] font-medium text-slate-400 tabular">
              {meta ? `${meta.yearMin} – ${meta.yearMax}` : "2024 – 2025"}
            </span>
            <span className="h-3 w-px bg-slate-700" />
            <Database className="h-3.5 w-3.5 text-lime-300/80" />
            <span className="text-[11px] font-medium text-slate-400 tabular">
              {meta ? `${meta.total.toLocaleString("en-US")} records` : "… records"}
            </span>
          </div>

          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              searchAndGo(query.trim());
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search designation…"
              aria-label="Search asteroid designation"
              className="h-8.5 w-40 border-slate-700/60 bg-slate-900/60 pl-8 text-xs text-slate-200 placeholder:text-slate-600 focus-visible:ring-emerald-400/40 sm:w-52"
            />
          </form>

          <HistoricalBadge className="hidden sm:inline-flex" />
        </div>
      </div>
    </header>
  );
}

/* ---------- Page footer ---------- */

export function PageFooter() {
  return (
    <footer className="mt-10 border-t border-slate-800/60 py-5 text-center">
      <p className="text-[11px] leading-relaxed text-slate-600">
        CosmicWatch · Near-Earth Object Intelligence System — built on the NASA/JPL SBDB
        Close-Approach Data API. Historical dataset (2024–2025), not a live tracking feed. No
        collision predictions or impact-risk assessments are made by this project.
      </p>
    </footer>
  );
}

/* ---------- Shell ---------- */

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <div className="cosmic-backdrop" aria-hidden />
      <div className="cosmic-nebula" aria-hidden />
      <div className="cosmic-stars" aria-hidden />
      <div className="cosmic-stars-bright" aria-hidden />
      <div className="cosmic-eclipse" aria-hidden />
      <Sidebar />
      <div className="relative z-10 lg:pl-64">
        <Header />
        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
