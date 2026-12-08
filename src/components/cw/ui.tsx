"use client";

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/* Accent types used across cards */
export type Accent = "emerald" | "lime" | "amber" | "rose";

export const accentText: Record<Accent, string> = {
  emerald: "text-emerald-300",
  lime: "text-lime-300",
  amber: "text-lime-300",
  rose: "text-emerald-100",
};

export const accentBg: Record<Accent, string> = {
  emerald: "bg-emerald-400/10 text-emerald-300 border-emerald-400/25",
  lime: "bg-lime-400/10 text-lime-300 border-lime-400/25",
  amber: "bg-lime-400/10 text-lime-300 border-lime-400/25",
  rose: "bg-white/5 text-emerald-100 border-white/15",
};

export const chartColor: Record<Accent, string> = {
  emerald: "#20c968",
  lime: "#a3e635",
  amber: "#a3e635",
  rose: "#f1f4f0",
};

/* ---------- Panel: standard card container ---------- */

export function Panel({
  title,
  description,
  icon: Icon,
  accent = "emerald",
  right,
  children,
  className,
  bodyClassName,
  glow,
}: {
  title?: string;
  description?: string;
  icon?: LucideIcon;
  accent?: Accent;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  glow?: boolean;
}) {
  return (
    <section
      className={cn(
        "panel overflow-hidden",
        glow && accent === "emerald" && "panel-glow-cyan",
        glow && accent === "emerald" && "panel-glow-violet",
        glow && accent === "emerald" && "panel-glow-emerald",
        className
      )}
    >
      {(title || right) && (
        <header className="flex flex-col gap-3 px-5 pt-5 pb-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6">
          <div className="flex items-start gap-3 min-w-0">
            {Icon && (
              <span
                className={cn(
                  "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                  accentBg[accent]
                )}
              >
                <Icon className="h-4.5 w-4.5" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-semibold tracking-wide text-slate-100">
                {title}
              </h2>
              {description && (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{description}</p>
              )}
            </div>
          </div>
          {right && <div className="shrink-0">{right}</div>}
        </header>
      )}
      <div className={cn("px-5 pb-5 sm:px-6", bodyClassName)}>{children}</div>
    </section>
  );
}

/* ---------- KPI card ---------- */

export function KpiCard({
  label,
  value,
  unit,
  description,
  icon: Icon,
  accent = "emerald",
  footer,
  featured = false,
}: {
  label: string;
  value: string;
  unit?: string;
  description: string;
  icon: LucideIcon;
  accent?: Accent;
  footer?: React.ReactNode;
  /** highlighted lead card (reference: emerald-tinted surface + badge) */
  featured?: boolean;
}) {
  return (
    <div
      className={cn(
        "panel group relative overflow-hidden p-5 transition-all duration-300 hover:-translate-y-0.5",
        featured
          ? "border-emerald-400/40 bg-gradient-to-br from-emerald-400/12 via-emerald-400/[0.04] to-transparent hover:border-emerald-400/60"
          : "hover:border-emerald-400/30"
      )}
    >
      {featured && (
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-400/15 blur-3xl"
        />
      )}
      <div
        aria-hidden
        className={cn(
          "absolute left-5 right-5 top-0 h-px opacity-40 transition-opacity duration-300 group-hover:opacity-90",
          accent === "emerald" && "bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent",
          accent === "lime" && "bg-gradient-to-r from-transparent via-lime-400/80 to-transparent",
          accent === "amber" && "bg-gradient-to-r from-transparent via-lime-400/80 to-transparent",
          accent === "rose" && "bg-gradient-to-r from-transparent via-lime-400/80 to-transparent"
        )}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          {label}
        </p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg border", accentBg[accent])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-[26px] font-bold leading-none tracking-tight text-slate-50 tabular">
          {value}
        </span>
        {unit && <span className="text-xs font-medium text-slate-400">{unit}</span>}
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-slate-500">{description}</p>
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  );
}

/* ---------- Stat tile (smaller than KPI) ---------- */

export function StatTile({
  label,
  value,
  sub,
  accent = "emerald",
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: Accent;
}) {
  return (
    <div className="rounded-xl border border-slate-700/40 bg-slate-900/40 p-4">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</p>
      <p className={cn("mt-1.5 font-display text-lg font-bold tabular", accentText[accent])}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
    </div>
  );
}

/* ---------- Historical-data badge ---------- */

export function HistoricalBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-lime-400/30 bg-lime-400/10 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-lime-300",
        className
      )}
      title="Static historical dataset extracted from the NASA/JPL CAD API — not a live feed"
    >
      <span className="cw-pulse h-1.5 w-1.5 rounded-full bg-lime-300" />
      Historical dataset
    </span>
  );
}

/* ---------- Empty state ---------- */

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  icon: Icon,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700/60 bg-slate-900/20 px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 h-8 w-8 text-slate-600" />}
      <p className="font-display text-sm font-semibold text-slate-300">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">{message}</p>
      {actionLabel && onAction && (
        <Button variant="outline" size="sm" onClick={onAction} className="mt-4 border-slate-600/60">
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

/* ---------- Loading skeleton blocks ---------- */

export function SkeletonPanel({ className }: { className?: string }) {
  return (
    <div className={cn("panel p-6", className)}>
      <div className="mb-4 h-4 w-40 animate-pulse rounded bg-slate-700/40" />
      <div className="h-48 animate-pulse rounded-lg bg-slate-800/40" />
    </div>
  );
}

export function LoadingView({ label }: { label: string }) {
  return (
    <div className="cw-fade-up space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="panel p-5">
            <div className="mb-3 h-3 w-24 animate-pulse rounded bg-slate-700/40" />
            <div className="h-7 w-28 animate-pulse rounded bg-slate-700/50" />
            <div className="mt-3 h-2.5 w-full animate-pulse rounded bg-slate-800/60" />
          </div>
        ))}
      </div>
      <SkeletonPanel />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SkeletonPanel />
        <SkeletonPanel />
      </div>
      <p className="text-center text-xs text-slate-500">{label}</p>
    </div>
  );
}

/* ---------- Cosmic loader: orbiting rings around a glowing core ---------- */

export function CosmicLoader({ label }: { label?: string }) {
  return (
    <div className="cw-fade-up flex min-h-[420px] flex-col items-center justify-center gap-8">
      <div className="relative h-36 w-36">
        {/* glow core */}
        <div className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/90 shadow-[0_0_36px_rgba(32,201,104,0.65),0_0_80px_rgba(32,201,104,0.3)]" />
        {/* orbit ring 1 */}
        <div className="cw-orbit-ring absolute inset-0">
          <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-lime-300 shadow-[0_0_10px_rgba(163,230,53,0.9)]" />
          <span className="absolute left-1/2 top-0 h-16 w-16 -translate-x-1/2 rounded-full border border-lime-300/25" />
        </div>
        {/* orbit ring 2 */}
        <div className="cw-orbit-ring-rev absolute inset-4 rounded-full border border-emerald-300/20">
          <span className="absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(32,201,104,0.9)]" />
        </div>
        {/* static faint rings */}
        <div className="absolute inset-8 rounded-full border border-slate-600/20" />
        <div className="absolute inset-0 rounded-full border border-slate-700/25" />
      </div>
      <div className="text-center">
        <p className="text-cosmic-gradient font-display text-lg font-bold tracking-wide">
          COSMICWATCH
        </p>
        <p className="mt-1.5 text-xs text-slate-500">{label ?? "Loading…"}</p>
      </div>
    </div>
  );
}

/* ---------- Error state ---------- */

export function ErrorView({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="panel mx-auto max-w-lg p-10 text-center">
      <p className="font-display text-lg font-semibold text-lime-300">Data loading failed</p>
      <p className="mt-2 text-sm text-slate-400">{message}</p>
      <Button onClick={onRetry} className="mt-6 bg-emerald-500 text-slate-950 hover:bg-emerald-400">
        <RotateCcw className="mr-2 h-4 w-4" /> Retry
      </Button>
    </div>
  );
}
