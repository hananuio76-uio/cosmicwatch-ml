"use client";

import { useMemo, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Search,
  X,
  CalendarDays,
  Ruler,
  Gauge,
  Telescope,
  ShieldAlert,
  Database,
  Globe2,
  Orbit,
  Tag,
  Layers,
  Sparkles,
  Info,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
} from "lucide-react";
import type { SceneAsteroid } from "@/lib/cw/scene";
import { auToKm, fmtDiameter } from "@/lib/cw/scene";
import { fmtDate } from "@/lib/cw/stats";
import { cn } from "@/lib/utils";

/* ---------- shared small UI atoms ---------- */

function TogglePill({
  icon: Icon,
  label,
  on,
  onChange,
}: {
  icon: typeof Orbit;
  label: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className={cn(
        "flex items-center gap-1.5 sm:gap-2 rounded-full border px-2.5 sm:px-3 py-1.5 text-[11px] font-medium transition-colors",
        on
          ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/15"
          : "border-slate-600/40 bg-slate-900/60 text-slate-400 hover:text-slate-300"
      )}
      aria-pressed={on}
      title={label}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">{label}</span>
      <span
        className={cn(
          "flex h-3.5 w-6.5 items-center rounded-full border px-0.5 transition-colors",
          on ? "border-emerald-400/50 bg-emerald-400/25" : "border-slate-600/50 bg-slate-800"
        )}
      >
        <span
          className={cn(
            "h-2.5 w-2.5 rounded-full transition-transform duration-200",
            on ? "translate-x-3 bg-emerald-300 shadow-[0_0_6px_rgba(32,201,104,0.8)]" : "translate-x-0 bg-slate-500"
          )}
        />
      </span>
    </button>
  );
}

function IconButton({
  icon: Icon,
  label,
  onClick,
  active,
}: {
  icon: typeof Orbit;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur-md transition-colors",
        active
          ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-200"
          : "border-slate-600/40 bg-slate-900/70 text-slate-300 hover:border-emerald-400/40 hover:text-emerald-200"
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

/* ---------- search box ---------- */

function SceneSearch({
  records,
  onSelect,
}: {
  records: { des: string; fullname: string; dist: number; orbit_id: number }[];
  onSelect: (rec: { des: string; orbit_id: number }) => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (query.length < 2) return [];
    return records
      .filter((r) => r.des.toLowerCase().includes(query) || r.fullname.toLowerCase().includes(query))
      .slice(0, 7);
  }, [q, records]);

  return (
    <div className="relative w-56 sm:w-64">
      <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
        <Search className="h-3.5 w-3.5 text-slate-500" />
      </div>
      <input
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Search designation…"
        className="w-full rounded-full border border-slate-600/40 bg-slate-950/85 py-2 pl-9 pr-3 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:border-emerald-400/50"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-slate-600/40 bg-[#040810]/97 shadow-2xl">
          {results.map((r, i) => (
            <button
              key={`${r.des}-${r.orbit_id}-${i}`}
              type="button"
              onMouseDown={(e) => {
                // fire before the input's blur hides the list
                e.preventDefault();
                onSelect({ des: r.des, orbit_id: r.orbit_id });
                setQ("");
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-xs text-slate-200 transition-colors hover:bg-emerald-400/10"
            >
              <span className="font-mono font-semibold text-emerald-200">{r.des}</span>
              <span className="text-[10px] text-slate-500">
                {r.dist.toFixed(r.dist < 0.001 ? 5 : 4)} AU
                <ChevronRight className="ml-1 inline h-3 w-3" />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- asteroid details panel ---------- */

function DetailRow({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: typeof Orbit;
  label: string;
  value: React.ReactNode;
  note?: string;
}) {
  return (
    <div className="border-b border-slate-700/30 px-4 py-2.5 last:border-0">
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{label}</span>
      </div>
      <div className="mt-1 pl-5.5 text-[13px] font-semibold text-slate-100">{value}</div>
      {note && <div className="mt-0.5 pl-5.5 text-[10px] leading-snug text-slate-500">{note}</div>}
    </div>
  );
}

export function AsteroidDetailsPanel({
  asteroid,
  onClose,
}: {
  asteroid: SceneAsteroid;
  onClose: () => void;
}) {
  const { record } = asteroid;
  const diameter = fmtDiameter(asteroid);
  const km = auToKm(record.dist);

  return (
    <div className="cw-fade-up pointer-events-auto w-[300px] max-w-[86vw] overflow-hidden rounded-2xl border border-emerald-400/25 bg-[#050a18]/95 shadow-[0_0_40px_rgba(32,201,104,0.12)] sm:w-[320px]">
      <header className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b border-slate-700/40 bg-[#08150d] px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-300" />
          <h3 className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-slate-100">
            Asteroid Details
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-emerald-400/40 bg-emerald-400/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-200">
            Selected
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-700/50 hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      <div className="flex items-center gap-3 px-4 pb-3 pt-3.5">
        {/* rocky thumbnail */}
        <div
          className="h-12 w-12 shrink-0 rounded-xl border border-slate-600/40"
          style={{
            background:
              "radial-gradient(circle at 32% 28%, #c8c2b8 0%, #8d8578 38%, #4c463c 78%, #262219 100%)",
            boxShadow: "inset -4px -5px 8px rgba(0,0,0,0.55), 0 0 14px rgba(32,201,104,0.15)",
          }}
        />
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold tracking-wide text-slate-50">{record.des}</p>
          <p className="truncate text-[10px] text-slate-500">
            {record.fullname && record.fullname !== record.des ? record.fullname : "Close-approach record"}
          </p>
        </div>
      </div>

      <DetailRow icon={CalendarDays} label="Approach Date" value={`${fmtDate(record.cd)} UTC`} />
      <DetailRow icon={Ruler} label="Miss Distance" value={`${record.dist.toFixed(record.dist < 0.001 ? 5 : 4)} AU`} />
      <DetailRow icon={Globe2} label="Distance (km)" value={`${Math.round(km).toLocaleString("en-US")} km`} />
      <DetailRow icon={Gauge} label="Relative Velocity" value={`${record.v_rel.toFixed(3)} km/s`} />
      <DetailRow
        icon={Layers}
        label="Diameter"
        value={diameter.value}
        note={diameter.note}
      />
      <DetailRow
        icon={ShieldAlert}
        label="Potentially Hazardous"
        value={
          record.h != null && record.h <= 22 ? (
            <span className="text-lime-300">Bright object — H {record.h.toFixed(2)} ≤ 22</span>
          ) : (
            <span className="text-slate-300">Not established</span>
          )
        }
        note="The dataset has no PHA/MOID field; status is never assumed here."
      />
      <DetailRow icon={Database} label="Data Source" value="NASA/JPL Close-Approach Data (CAD)" />
    </div>
  );
}

/* ---------- mission overview (nothing selected) ---------- */

export function MissionOverviewPanel({
  total,
  period,
  closest,
  fastest,
  onClose,
}: {
  total: number;
  period: string;
  closest: SceneAsteroid | null;
  fastest: SceneAsteroid | null;
  onClose: () => void;
}) {
  return (
    <div className="cw-fade-up pointer-events-auto w-[300px] max-w-[86vw] overflow-hidden rounded-2xl border border-slate-600/35 bg-[#050a18]/95 shadow-2xl sm:w-[320px]">
      <header className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b border-slate-700/40 bg-[#0c130a] px-4 py-3">
        <div className="flex items-center gap-2">
          <Telescope className="h-4 w-4 text-lime-300" />
          <h3 className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-slate-100">
            Mission Overview
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-700/50 hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </header>
      <div className="space-y-3 px-4 py-3.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-slate-700/40 bg-slate-900/50 px-3 py-2">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">Records</p>
            <p className="mt-0.5 font-display text-base font-bold text-slate-100">{total.toLocaleString("en-US")}</p>
          </div>
          <div className="rounded-lg border border-slate-700/40 bg-slate-900/50 px-3 py-2">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">Coverage</p>
            <p className="mt-0.5 font-display text-base font-bold text-slate-100">{period}</p>
          </div>
        </div>
        {closest && (
          <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/5 px-3 py-2">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">Closest approach</p>
            <p className="mt-0.5 text-[12px] font-semibold text-emerald-200">
              {closest.record.des} · {closest.record.dist.toFixed(5)} AU
            </p>
            <p className="text-[10px] text-slate-500">{fmtDate(closest.record.cd)} UTC</p>
          </div>
        )}
        {fastest && (
          <div className="rounded-lg border border-lime-400/25 bg-lime-400/5 px-3 py-2">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">Fastest encounter</p>
            <p className="mt-0.5 text-[12px] font-semibold text-lime-200">
              {fastest.record.des} · {fastest.record.v_rel.toFixed(2)} km/s
            </p>
          </div>
        )}
        <p className="text-[10px] leading-relaxed text-slate-500">
          Click any asteroid to inspect its verified close-approach record. Orbit paths shown are{" "}
          <span className="font-semibold text-slate-400">schematic illustrations</span> — the dataset documents
          historical approaches, not live ephemerides.
        </p>
      </div>
    </div>
  );
}


/* ---------- historical close-approach timeline ---------- */

function ApproachTimeline({
  timeline,
  selected,
  shifted,
  onSelect,
}: {
  timeline: TimelineMonth[];
  selected: SceneAsteroid | null;
  shifted: boolean;
  onSelect: (m: TimelineMonth) => void;
}) {
  const withData = timeline.filter((m) => m.count > 0);
  if (withData.length === 0) return null;

  const selectedKey = selected ? selected.record.cd.slice(0, 7) : null;

  return (
    <div
      className={cn(
        "pointer-events-auto absolute bottom-[104px] hidden rounded-2xl border border-slate-600/35 bg-[#040810]/95 px-4 pb-3 pt-2.5 sm:block",
        shifted
          ? "sm:left-4 sm:right-[21.5rem] sm:w-auto sm:max-w-[820px]"
          : "sm:left-1/2 sm:right-auto sm:w-[min(94%,820px)] sm:-translate-x-1/2"
      )}
    >
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          <CalendarDays className="h-3 w-3 text-emerald-300" />
          Historical Close Approaches (2024–2025)
        </p>
        {selected ? (
          <p className="rounded-full border border-emerald-400/35 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
            {selected.record.cd.slice(8, 10)} {selected.record.cd.slice(5, 7) !== "00" ? "" : ""}
            {new Date(`${selected.record.cd.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
            {" · "}
            {selected.record.des}
          </p>
        ) : (
          <p className="text-[10px] text-slate-500">select a month to inspect its first recorded approach</p>
        )}
      </div>
      <div className="relative mt-2.5">
        <div className="absolute left-0 right-0 top-[4.5px] h-px bg-slate-600/40" />
        <div className="relative flex justify-between">
          {timeline.map((m) => {
            const active = m.key === selectedKey;
            const has = m.count > 0;
            return (
              <button
                key={m.key}
                type="button"
                disabled={!has}
                onClick={() => onSelect(m)}
                title={has ? `${m.label} ${m.year} · ${m.count.toLocaleString("en-US")} approaches` : `${m.label} ${m.year} — no records`}
                aria-label={has ? `Select ${m.label} ${m.year}` : `${m.label} ${m.year} — no records`}
                className={cn(
                  "group relative -mx-1 flex-1 px-1 pb-1",
                  !has && "cursor-default"
                )}
              >
                <span
                  className={cn(
                    "block h-[7px] w-[7px] rounded-full transition-all",
                    active
                      ? "mx-auto h-[9px] w-[9px] bg-emerald-300 shadow-[0_0_8px_rgba(32,201,104,0.95)] ring-2 ring-emerald-400/40"
                      : has
                        ? "mx-auto bg-emerald-400/70 group-hover:bg-emerald-300"
                        : "mx-auto bg-slate-700"
                  )}
                />
                <span
                  className={cn(
                    "mt-1 block text-center text-[8px]",
                    active ? "font-bold text-emerald-200" : "text-slate-600",
                    m.label === "Jan" || active ? "opacity-100" : "opacity-0 sm:opacity-60"
                  )}
                >
                  {m.label === "Jan" ? m.year : m.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- the composed overlay ---------- */

export interface TimelineMonth {
  key: string; // "2024-10"
  label: string; // "Oct"
  year: number;
  count: number;
  des: string; // first record's designation that month ("" when none)
  orbitId: number;
  day: number; // first record's approach day (0 when none)
}

export interface SceneOverlayProps {
  compact: boolean;
  paused: boolean;
  onTogglePause: () => void;
  onResetView: () => void;
  showTrajectories: boolean;
  showLabels: boolean;
  showAtmosphere: boolean;
  autoRotate: boolean;
  setAutoRotate: (v: boolean) => void;
  timeline: TimelineMonth[];
  onSelectMonth: (m: TimelineMonth) => void;
  setShowTrajectories: (v: boolean) => void;
  setShowLabels: (v: boolean) => void;
  setShowAtmosphere: (v: boolean) => void;
  selected: SceneAsteroid | null;
  onClosePanel: () => void;
  mission: { total: number; period: string; closest: SceneAsteroid | null; fastest: SceneAsteroid | null };
  allRecords: { des: string; fullname: string; dist: number; orbit_id: number }[];
  onSearchSelect: (rec: { des: string; orbit_id: number }) => void;
  onFullscreen: () => void;
  panelOpen: boolean;
  onTogglePanel: () => void;
}

export function SceneOverlay(props: SceneOverlayProps) {
  const {
    compact, paused, onTogglePause, onResetView,
    showTrajectories, showLabels, showAtmosphere,
    autoRotate, setAutoRotate, timeline, onSelectMonth,
    setShowTrajectories, setShowLabels, setShowAtmosphere,
    selected, onClosePanel, mission, allRecords, onSearchSelect, onFullscreen,
    panelOpen, onTogglePanel,
  } = props;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* top-right search */}
      {!compact && (
        <div className="pointer-events-auto absolute right-3 top-3 sm:right-4 sm:top-4">
          <SceneSearch records={allRecords} onSelect={onSearchSelect} />
        </div>
      )}

      {/* left toolbar */}
      <div className="pointer-events-auto absolute left-3 top-3 flex flex-col gap-2 sm:left-4 sm:top-4">
        <IconButton icon={paused ? Play : Pause} label={paused ? "Resume animation" : "Pause animation"} onClick={onTogglePause} active={paused} />
        <IconButton icon={RotateCcw} label="Reset camera view" onClick={onResetView} />
        {!compact && <IconButton icon={Telescope} label="Fullscreen the scene" onClick={onFullscreen} />}
        <IconButton icon={Info} label={panelOpen ? "Hide info panel" : "Show info panel"} onClick={onTogglePanel} active={panelOpen} />
      </div>

      {/* info panel — right column on desktop, bottom sheet on mobile */}
      {(panelOpen || selected) && (
        <div className="pointer-events-auto absolute inset-x-2 bottom-[6.5rem] top-auto z-30 max-h-[64%] overflow-y-auto sm:inset-x-auto sm:bottom-auto sm:max-h-[calc(100%-11.5rem)] sm:overflow-y-auto sm:right-4 sm:top-16">
          {selected ? (
            <AsteroidDetailsPanel asteroid={selected} onClose={onClosePanel} />
          ) : (
            <MissionOverviewPanel
              total={mission.total}
              period={mission.period}
              closest={mission.closest}
              fastest={mission.fastest}
              onClose={onClosePanel}
            />
          )}
        </div>
      )}

      {/* bottom control bar — stays clear of the info panel when it's open */}
      <div
        className={cn(
          "pointer-events-auto absolute bottom-3 left-1/2 flex max-w-[94%] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border border-slate-600/35 bg-[#040810]/95 px-2 sm:px-3 py-2",
          panelOpen || !!selected
            ? "sm:left-4 sm:right-[21.5rem] sm:w-auto sm:translate-x-0 sm:max-w-none"
            : null
        )}
      >
        <button
          type="button"
          onClick={onResetView}
          className="flex items-center gap-1.5 sm:gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/12 px-2.5 sm:px-3.5 py-1.5 text-[11px] font-semibold text-emerald-200 transition-colors hover:bg-emerald-400/20"
        >
          <Globe2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Earth View</span>
        </button>
        <TogglePill icon={Orbit} label="Trajectories" on={showTrajectories} onChange={setShowTrajectories} />
        <TogglePill icon={Tag} label="Labels" on={showLabels} onChange={setShowLabels} />
        <TogglePill icon={Layers} label="Atmosphere" on={showAtmosphere} onChange={setShowAtmosphere} />
        {!compact && (
          <TogglePill icon={RefreshCw} label="Auto Rotate" on={autoRotate} onChange={setAutoRotate} />
        )}
      </div>

      {/* historical close-approach timeline (full experience only) */}
      {!compact && (
        <ApproachTimeline
          timeline={timeline}
          selected={selected}
          shifted={panelOpen || !!selected}
          onSelect={onSelectMonth}
        />
      )}
    </div>
  );
}
