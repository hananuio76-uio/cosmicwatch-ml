"use client";

import dynamic from "next/dynamic";
import { Box, Move3d } from "lucide-react";
import { Panel } from "../ui";
import { useCosmicWatch } from "../store";

/* WebGL must run in the browser only — load the scene client-side */
const CosmicScene = dynamic(() => import("../three/CosmicScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[420px] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="relative h-14 w-14">
          <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/90 shadow-[0_0_20px_rgba(32,201,104,0.6)]" />
          <div className="absolute inset-0 animate-spin rounded-full border border-emerald-300/25 [animation-duration:2.4s]">
            <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-lime-300" />
          </div>
        </div>
        <p className="text-[11px] text-slate-500">Booting 3D engine…</p>
      </div>
    </div>
  ),
});

export function Intel3DView() {
  const { meta, records } = useCosmicWatch();

  return (
    <div className="cw-fade-up space-y-4">
      <Panel
        title="3D Intelligence — Interactive NEO Scene"
        description="Drag to orbit · scroll/pinch to zoom · click an asteroid to inspect its verified close-approach record."
        icon={Move3d}
        accent="emerald"
        right={
          <span className="hidden items-center gap-1.5 rounded-full border border-lime-400/40 bg-lime-400/10 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wider text-lime-300 sm:flex">
            <Box className="h-3 w-3" />
            Schematic view
          </span>
        }
        bodyClassName="p-3 sm:p-4"
        glow
      >
        <div className="h-[calc(100dvh-230px)] min-h-[520px] w-full sm:min-h-[560px]">
          {records.length > 0 ? (
            <CosmicScene />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-500">
              Waiting for dataset…
            </div>
          )}
        </div>
      </Panel>

      <Panel title="How to read this scene" icon={Box} accent="emerald">
        <div className="grid grid-cols-1 gap-3 text-[12px] leading-relaxed text-slate-400 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
            <p className="mb-1 font-semibold text-emerald-200">What is real</p>
            Designations, close-approach dates &amp; times, miss distances (AU and km), relative velocities,
            absolute magnitudes and — for nine objects — measured diameters all come from the{" "}
            <span className="text-slate-300">asteroid_approaches</span> table
            {meta ? ` (${meta.yearMin}–${meta.yearMax})` : ""}. Faster asteroids genuinely move faster in the
            scene because speed is tied to each record&apos;s real v_rel.
          </div>
          <div className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
            <p className="mb-1 font-semibold text-lime-200">What is schematic</p>
            The dataset holds no orbital elements, so orbit shapes, tilts and positions are deterministic
            illustrations seeded per record — and orbit radii are log-compressed, because at true scale every
            approach inside 0.05 AU would vanish inside the Earth. Paths never depict collisions.
          </div>
          <div className="rounded-lg border border-slate-700/40 bg-slate-900/40 p-3.5">
            <p className="mb-1 font-semibold text-emerald-200">How sizes are shown</p>
            Rock size reflects each object&apos;s estimated physical size: measured diameters where available,
            otherwise the standard H-magnitude estimate (D = 1329·10^(−H/5) / √p, albedo 0.05–0.25 assumed).
            The details panel always states which kind of value you are looking at.
          </div>
        </div>
      </Panel>
    </div>
  );
}
