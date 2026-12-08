"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ScatterChart,
  Scatter,
  ReferenceLine,
} from "recharts";
import type { Bin, BoxStats } from "@/lib/cw/stats";
import { fmt, fmtDate, lunarDistance } from "@/lib/cw/stats";
import type { AsteroidRecord } from "@/lib/cw/types";
import { chartColor, type Accent } from "./ui";

const AXIS_STYLE = { fontSize: 11, fill: "#8195b3" };

const TOOLTIP_STYLE = {
  backgroundColor: "rgba(8, 13, 27, 0.92)",
  border: "1px solid rgba(32, 201, 104, 0.28)",
  borderRadius: "12px",
  fontSize: "12px",
  color: "#dbe4f0",
  boxShadow: "0 12px 36px rgba(0,0,0,0.6), 0 0 0 1px rgba(125,211,252,0.08)",
  padding: "10px 12px",
  backdropFilter: "blur(8px)",
} as const;

/* ---------- Histogram ---------- */

export function HistogramChart({
  bins,
  accent = "emerald",
  xLabel,
  highlightBelow,
  height = 260,
}: {
  bins: Bin[];
  accent?: Accent;
  xLabel: string;
  highlightBelow?: number;
  height?: number;
}) {
  const color = chartColor[accent];
  return (
    <div style={{ height }} data-testid="histogram">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={bins} margin={{ top: 8, right: 8, bottom: 22, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={AXIS_STYLE}
            tickLine={false}
            axisLine={{ stroke: "rgba(107,149,203,0.3)" }}
            interval="preserveStartEnd"
            minTickGap={28}
            label={{
              value: xLabel,
              position: "insideBottom",
              offset: -14,
              style: { ...AXIS_STYLE, fontSize: 11 },
            }}
          />
          <YAxis
            tick={AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={40}
          />
          <Tooltip
            cursor={{ fill: "rgba(32, 201, 104, 0.06)" }}
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number | string) => [
              `${Number(value).toLocaleString("en-US")} records`,
              "Count",
            ]}
            labelFormatter={(label: string, payload) => {
              const p = payload?.[0]?.payload as Bin | undefined;
              return p ? `${fmt(p.from, 4)} – ${fmt(p.to, 4)} ${xLabel}` : label;
            }}
          />
          <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={38}>
            {bins.map((b, i) => (
              <Cell
                key={i}
                fill={highlightBelow !== undefined && b.to <= highlightBelow ? "#a3e635" : color}
                fillOpacity={0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------- Yearly comparison bar chart with value labels ---------- */

export function YearlyBarChart({
  data,
  height = 240,
}: {
  data: { label: string; value: number }[];
  height?: number;
}) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 24, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_STYLE} tickLine={false} axisLine={{ stroke: "rgba(107,149,203,0.3)" }} />
          <YAxis tick={AXIS_STYLE} tickLine={false} axisLine={false} width={44} />
          <Tooltip
            cursor={{ fill: "rgba(32, 201, 104, 0.06)" }}
            contentStyle={TOOLTIP_STYLE}
            formatter={(value: number | string) => [Number(value).toLocaleString("en-US"), "Records"]}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={90}>
            {data.map((_, i) => (
              <Cell key={i} fill={i === 0 ? "#20c968" : "#a3e635"} fillOpacity={0.88} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="mt-1 flex justify-center gap-6">
        {data.map((d, i) => (
          <span key={d.label} className="text-xs text-slate-400">
            <span className="font-display text-sm font-bold tabular" style={{ color: i === 0 ? "#20c968" : "#a3e635" }}>
              {d.value.toLocaleString("en-US")}
            </span>{" "}
            approaches in {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Distance vs Velocity scatter ---------- */

export interface ScatterDatum {
  des: string;
  cd: string;
  dist: number;
  v_rel: number;
}

export function ScatterPlot({
  points,
  height = 340,
  highlight,
}: {
  points: ScatterDatum[];
  height?: number;
  highlight?: { des: string; color: string }[];
}) {
  const highlightSet = useMemo(
    () => new Map((highlight ?? []).map((h) => [h.des, h.color])),
    [highlight]
  );

  const markClosest = useMemo(() => {
    if (!points.length) return null;
    return points.reduce((a, b) => (b.dist < a.dist ? b : a));
  }, [points]);

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 12, right: 16, bottom: 26, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            type="number"
            dataKey="dist"
            name="Distance"
            tick={AXIS_STYLE}
            tickLine={false}
            axisLine={{ stroke: "rgba(107,149,203,0.3)" }}
            domain={[0, "auto"]}
            tickFormatter={(v: number) => fmt(v, 2)}
            label={{
              value: "Distance (AU)",
              position: "insideBottom",
              offset: -16,
              style: AXIS_STYLE,
            }}
          />
          <YAxis
            type="number"
            dataKey="v_rel"
            name="Velocity"
            tick={AXIS_STYLE}
            tickLine={false}
            axisLine={false}
            width={44}
            tickFormatter={(v: number) => fmt(v, 0)}
            label={{ value: "v_rel (km/s)", angle: -90, position: "insideLeft", style: AXIS_STYLE }}
          />
          <ReferenceLine
            x={0.05}
            stroke="rgba(163, 230, 53, 0.4)"
            strokeDasharray="4 4"
            label={{ value: "0.05 AU cut-off", position: "insideTopRight", fill: "#7688a3", fontSize: 10 }}
          />
          <Tooltip
            cursor={{ strokeDasharray: "3 3", stroke: "rgba(32,201,104,0.4)" }}
            contentStyle={TOOLTIP_STYLE}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as ScatterDatum;
              return (
                <div style={TOOLTIP_STYLE}>
                  <p className="font-display text-[13px] font-bold text-emerald-300">{p.des}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{fmtDate(p.cd)}</p>
                  <div className="mt-2 space-y-0.5 text-[11.5px] tabular">
                    <p className="text-slate-300">
                      Distance: <span className="font-semibold text-emerald-300">{fmt(p.dist, 5)} AU</span>
                      <span className="ml-1 text-slate-500">({lunarDistance(p.dist).toFixed(1)} LD)</span>
                    </p>
                    <p className="text-slate-300">
                      Velocity: <span className="font-semibold text-lime-300">{fmt(p.v_rel, 3)} km/s</span>
                    </p>
                  </div>
                </div>
              );
            }}
          />
          <Scatter
            data={points}
            fillOpacity={0.55}
            isAnimationActive={false}
            shape={(props: { cx?: number; cy?: number; payload?: ScatterDatum }) => {
              const { cx, cy, payload } = props;
              if (cx == null || cy == null || !payload) return <g />;
              const fill =
                highlightSet.get(payload.des) ??
                (markClosest && payload.des === markClosest.des ? "#34d399" : "#20c968");
              const isHighlight =
                highlightSet.has(payload.des) || (markClosest && payload.des === markClosest.des);
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHighlight ? 5.5 : 3.5}
                  fill={fill}
                  fillOpacity={isHighlight ? 0.95 : 0.55}
                />
              );
            }}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------- Box plot (custom SVG) ---------- */

export function BoxPlotChart({ boxes, unit = "km/s" }: { boxes: BoxStats[]; unit?: string }) {
  const W = 720;
  const H = 300;
  const padL = 104;
  const padR = 24;
  const padT = 28;
  const padB = 40;
  const lo = Math.min(...boxes.map((b) => b.outliers.length ? Math.min(b.whiskerLow, ...b.outliers) : b.whiskerLow)) * 0.98;
  const hi = Math.max(...boxes.map((b) => b.outliers.length ? Math.max(b.whiskerHigh, ...b.outliers) : b.whiskerHigh)) * 1.02;
  const x = (v: number) => padL + ((v - lo) / (hi - lo || 1)) * (W - padL - padR);
  const rowH = (H - padT - padB) / boxes.length;
  const boxW = Math.min(120, rowH * 0.9);
  const gridLines = 5;
  const gridVals = Array.from({ length: gridLines }, (_, i) => lo + ((hi - lo) * i) / (gridLines - 1));

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[560px]" role="img" aria-label="Velocity box plot">
        {gridVals.map((v, i) => (
          <g key={i}>
            <line x1={x(v)} y1={padT} x2={x(v)} y2={H - padB} stroke="rgba(107,149,203,0.12)" />
            <text x={x(v)} y={H - padB + 16} textAnchor="middle" fontSize="10.5" fill="#7688a3">
              {fmt(v, 0)}
            </text>
          </g>
        ))}
        <text x={W / 2} y={H - 6} textAnchor="middle" fontSize="11" fill="#7688a3">
          Relative velocity ({unit})
        </text>
        {boxes.map((b, i) => {
          const cy = padT + rowH * i + rowH / 2;
          const color = i === 0 ? "#20c968" : i === 1 ? "#a3e635" : "#34d399";
          return (
            <g key={b.label}>
              {/* whiskers */}
              <line x1={x(b.whiskerLow)} y1={cy} x2={x(b.q1)} y2={cy} stroke={color} strokeWidth="1.4" />
              <line x1={x(b.q3)} y1={cy} x2={x(b.whiskerHigh)} y2={cy} stroke={color} strokeWidth="1.4" />
              <line x1={x(b.whiskerLow)} y1={cy - 8} x2={x(b.whiskerLow)} y2={cy + 8} stroke={color} strokeWidth="1.4" />
              <line x1={x(b.whiskerHigh)} y1={cy - 8} x2={x(b.whiskerHigh)} y2={cy + 8} stroke={color} strokeWidth="1.4" />
              {/* box */}
              <rect
                x={x(b.q1)}
                y={cy - boxW / 2}
                width={Math.max(2, x(b.q3) - x(b.q1))}
                height={boxW}
                rx="4"
                fill={`${color}22`}
                stroke={color}
                strokeWidth="1.6"
              />
              {/* median */}
              <line
                x1={x(b.median)}
                y1={cy - boxW / 2}
                x2={x(b.median)}
                y2={cy + boxW / 2}
                stroke={color}
                strokeWidth="2.4"
              />
              {/* outliers */}
              {b.outliers.slice(0, 200).map((v, j) => (
                <circle key={j} cx={x(v)} cy={cy} r="2.4" fill="#a3e635" fillOpacity="0.65" />
              ))}
              {/* label */}
              <text x={padL - 10} y={cy + 4} textAnchor="end" fontSize="11.5" fill="#c3cfe2" fontWeight="600">
                {b.label}
              </text>
              <text x={padL - 10} y={cy + 17} textAnchor="end" fontSize="9.5" fill="#7688a3">
                n={b.n.toLocaleString("en-US")}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-center text-[11px] text-slate-500">
        Box = IQR (Q1–Q3), center line = median, whiskers = 1.5 × IQR range, <span className="text-lime-300">red dots</span> = statistical outliers
      </p>
    </div>
  );
}

/* ---------- Correlation heatmap ---------- */

export function CorrelationHeatmap({
  vars,
  matrix,
}: {
  vars: string[];
  matrix: number[][];
}) {
  const cellColor = (r: number) => {
    if (!Number.isFinite(r)) return "rgba(100, 116, 139, 0.15)";
    if (r >= 0) {
      const a = 0.08 + r * 0.72;
      return `rgba(32, 201, 104, ${a.toFixed(3)})`;
    }
    const a = 0.08 + Math.abs(r) * 0.72;
    return `rgba(163, 230, 53, ${a.toFixed(3)})`;
  };

  return (
    <div className="overflow-x-auto">
      <table className="min-w-[480px] border-separate border-spacing-1">
        <thead>
          <tr>
            <th className="p-1" />
            {vars.map((v) => (
              <th key={v} className="p-1 text-center font-mono text-[11px] font-medium text-slate-400">
                {v}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <th className="p-1 pr-2 text-right font-mono text-[11px] font-medium text-slate-400">
                {vars[i]}
              </th>
              {row.map((r, j) => (
                <td
                  key={j}
                  className="h-11 w-14 rounded-md text-center font-mono text-[11px] font-semibold tabular transition-transform hover:scale-105"
                  style={{
                    background: cellColor(r),
                    color: Math.abs(r) > 0.55 ? "#04060d" : "#c3cfe2",
                  }}
                  title={`Pearson r(${vars[i]}, ${vars[j]}) = ${fmt(r, 4)}`}
                >
                  {i === j ? "1" : fmt(r, 3)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 flex items-center justify-center gap-4 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-6 rounded" style={{ background: "linear-gradient(90deg, rgba(32,201,104,0.15), rgba(32,201,104,0.85))" }} />
          Positive correlation
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-6 rounded" style={{ background: "linear-gradient(90deg, rgba(163,230,53,0.85), rgba(163,230,53,0.15))" }} />
          Negative correlation
        </span>
        <span>Complete-case Pearson r, n varies per pair</span>
      </div>
    </div>
  );
}

/* ---------- Missing values horizontal bars ---------- */

export function MissingValueBars({
  data,
}: {
  data: { column: string; missing: number; total: number }[];
}) {
  const max = Math.max(...data.map((d) => d.missing), 1);
  return (
    <div className="space-y-2.5">
      {data.map((d) => {
        const pct = (d.missing / d.total) * 100;
        const widthPct = (d.missing / max) * 100;
        const full = d.missing === 0;
        return (
          <div key={d.column} className="flex items-center gap-3">
            <span className="w-32 shrink-0 truncate font-mono text-[11.5px] text-slate-400">{d.column}</span>
            <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-slate-800/60">
              <div
                className="h-full rounded-md transition-all duration-500"
                style={{
                  width: `${Math.max(widthPct, d.missing > 0 ? 1.5 : 0)}%`,
                  background: full
                    ? "linear-gradient(90deg, rgba(52,211,153,0.7), rgba(52,211,153,0.35))"
                    : pct > 90
                      ? "linear-gradient(90deg, rgba(251,113,133,0.8), rgba(251,113,133,0.4))"
                      : "linear-gradient(90deg, rgba(251,191,36,0.8), rgba(251,191,36,0.4))",
                }}
              />
            </div>
            <span className="w-40 shrink-0 text-right text-[11px] tabular text-slate-400">
              {d.missing.toLocaleString("en-US")} missing
              <span className="ml-1 text-slate-600">({pct.toFixed(1)}%)</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Top-N horizontal bar (distance comparison etc.) ---------- */

export function TopNBars({
  data,
  unit,
  accent = "emerald",
  formatter = (v: number) => fmt(v, 4),
}: {
  data: { label: string; value: number; sub?: string }[];
  unit: string;
  accent?: Accent;
  formatter?: (v: number) => string;
}) {
  const color = chartColor[accent];
  const max = Math.max(...data.map((d) => d.value));
  return (
    <div className="space-y-2.5">
      {data.map((d, i) => (
        <div key={`${d.label}-${i}`} className="flex items-center gap-3">
          <span className="w-28 shrink-0 truncate font-mono text-[11.5px] font-medium text-slate-300" title={d.label}>
            {d.label}
          </span>
          <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-slate-800/60">
            <div
              className="h-full rounded-md"
              style={{
                width: `${Math.max((d.value / (max || 1)) * 100, 1.5)}%`,
                background: `linear-gradient(90deg, ${color}bb, ${color}44)`,
              }}
            />
          </div>
          <span className="w-36 shrink-0 text-right text-[11px] tabular text-slate-400">
            <span className="font-semibold text-slate-200">{formatter(d.value)}</span> {unit}
            {d.sub && <span className="block text-slate-600">{d.sub}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}
