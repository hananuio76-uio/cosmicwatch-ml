"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  Suspense,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { MonitorOff } from "lucide-react";
import type { AsteroidRecord, DatasetMeta } from "@/lib/cw/types";
import {
  buildSceneAsteroid,
  pickSceneRecords,
  type SceneAsteroid,
} from "@/lib/cw/scene";
import { Earth } from "./Earth";
import { Asteroids } from "./Asteroids";
import { Trajectories } from "./Trajectories";
import { SceneOverlay, type TimelineMonth } from "./SceneOverlay";
import { useCosmicWatch } from "../store";
import type { SimRef } from "./sim";

interface CosmicSceneProps {
  compact?: boolean;
}

/* ---------- simulation clock: one accumulator drives everything ---------- */

function SimClock({ onTick }: { onTick: (delta: number) => void }) {
  useFrame((_, delta) => {
    onTick(delta);
  });
  return null;
}

/* ---------- camera rig: damping controls + smooth focus/reset ---------- */

const DEFAULT_CAM = new THREE.Vector3(0, 1.55, 7.0);
const ORIGIN = new THREE.Vector3(0, 0, 0);

function CameraRig({
  focusRef,
  resetRef,
  reducedMotion,
  enableZoom = true,
  autoRotate = false,
}: {
  focusRef: React.MutableRefObject<THREE.Group | null>;
  resetRef: React.MutableRefObject<boolean>;
  reducedMotion: boolean;
  /** compact hero panels keep the page scroll free — wheel zooms only in the full view */
  enableZoom?: boolean;
  /** slow cinematic orbit, toggled from the control bar */
  autoRotate?: boolean;
}) {
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const controls = controlsRef.current as unknown as {
      target: THREE.Vector3;
      update: () => void;
    } | null;
    if (!controls) return;

    if (resetRef.current) {
      camera.position.lerp(DEFAULT_CAM, 0.06);
      controls.target.lerp(ORIGIN, 0.08);
      if (camera.position.distanceTo(DEFAULT_CAM) < 0.04) resetRef.current = false;
    } else {
      const sel = focusRef.current;
      if (sel) {
        tmp.copy(sel.position);
        controls.target.lerp(tmp, 0.07);
      } else {
        controls.target.lerp(ORIGIN, 0.04);
      }
    }
    controls.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      enableZoom={enableZoom}
      autoRotate={autoRotate}
      autoRotateSpeed={0.55}
      dampingFactor={reducedMotion ? 0.2 : 0.08}
      rotateSpeed={0.65}
      zoomSpeed={0.8}
      panSpeed={0.5}
      minDistance={1.7}
      maxDistance={22}
    />
  );
}

/* ---------- DOM label layer (replaces drei <Html>: no portals, no unmount errors) ---------- */

function LabelLayer({
  asteroids,
  labelEls,
  showLabels,
  selectedIndex,
  hoverIndex,
}: {
  asteroids: SceneAsteroid[];
  labelEls: React.MutableRefObject<Map<number, HTMLDivElement | null>>;
  showLabels: boolean;
  selectedIndex: number;
  hoverIndex: number | null;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {asteroids.map((a, i) => {
        const bright = i === selectedIndex || i === hoverIndex;
        if (!showLabels && !bright) return null;
        const r = a.record;
        return (
          <div
            key={`${r.des}-${r.orbit_id}-${i}`}
            ref={(el) => {
              labelEls.current.set(i, el);
            }}
            className="absolute left-0 top-0 whitespace-nowrap select-none"
            style={{
              willChange: "transform",
              transition: "opacity 140ms ease",
              opacity: 0,
            }}
          >
            {bright ? (
              <span
                className="block -translate-y-full rounded-md border px-2 py-1 text-[10px] font-semibold"
                style={{
                  borderColor: i === selectedIndex ? "rgba(32,201,104,0.85)" : "rgba(74,88,78,0.55)",
                  backgroundColor: i === selectedIndex ? "rgba(6,22,14,0.8)" : "rgba(10,14,12,0.72)",
                  color: i === selectedIndex ? "#86efac" : "#cbd5e1",
                  boxShadow: i === selectedIndex ? "0 0 18px rgba(32,201,104,0.35)" : "none",
                }}
              >
                {r.des}
                <span className="ml-1.5 font-normal text-slate-400">
                  {r.dist.toFixed(r.dist < 0.001 ? 5 : 4)} AU
                </span>
              </span>
            ) : (
              <span
                className="block -translate-y-full rounded px-1.5 py-0.5 text-[9.5px] font-medium tracking-wide"
                style={{ backgroundColor: "rgba(2,6,23,0.45)", color: "#94a3b8" }}
              >
                {r.des}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Projects each tracked asteroid into screen space and drives its chip with
 * direct DOM writes — no React re-renders, no portals.
 */
function LabelSync({
  asteroids,
  groupRefs,
  labelEls,
}: {
  asteroids: SceneAsteroid[];
  groupRefs: React.MutableRefObject<Map<number, THREE.Group>>;
  labelEls: React.MutableRefObject<Map<number, HTMLDivElement | null>>;
}) {
  const { camera, size } = useThree();
  const scratch = useRef({
    v: new THREE.Vector3(),
    camDir: new THREE.Vector3(),
    toRock: new THREE.Vector3(),
  });

  useFrame(() => {
    const { v, camDir, toRock } = scratch.current;
    const camDist = camera.position.length();
    camDir.copy(camera.position).negate().normalize();
    for (let i = 0; i < asteroids.length; i++) {
      const el = labelEls.current.get(i);
      if (!el) continue;
      const group = groupRefs.current.get(i);
      if (!group) {
        el.style.opacity = "0";
        continue;
      }
      const world = group.position;
      // hide chips when the rock is hidden behind the Earth (origin, r≈1)
      toRock.copy(world).sub(camera.position);
      const dRock = toRock.length();
      const proj = toRock.dot(camDir) * dRock;
      const perp = Math.sqrt(Math.max(0, dRock * dRock - proj * proj));
      const behind = dRock > camDist && proj > 0 && perp < 1.06;

      v.copy(world);
      v.y += asteroids[i].radius + 0.12;
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * size.width;
      const y = (-v.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = behind || v.z > 1 ? "0" : "1";
    }
  });
  return null;
}

/* ---------- WebGL capability probe ---------- */

/**
 * Centers the scene content in the region LEFT of the floating info panel.
 * Uses the camera's view offset (a projection-level shift) — not CSS — so
 * orbits, labels and controls all stay consistent.
 */
function ViewOffset({ enabled, panelWidth }: { enabled: boolean; panelWidth: number }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (enabled && size.width > panelWidth * 2.4) {
      // positive x offset shifts the projection window right, moving the
      // rendered Earth left into the visible area beside the info panel
      cam.setViewOffset(size.width, size.height, panelWidth / 2, 0, size.width, size.height);
    } else {
      cam.clearViewOffset();
    }
    return () => {
      cam.clearViewOffset();
    };
  }, [camera, size.width, size.height, enabled, panelWidth]);

  return null;
}

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

/* ---------- loading veil ---------- */

function SceneLoader({ label }: { label: string }) {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-slate-950/60 backdrop-blur-sm">
      <div className="relative h-16 w-16">
        <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/90 shadow-[0_0_24px_rgba(32,201,104,0.6)]" />
        <div className="absolute inset-0 animate-spin rounded-full border border-emerald-300/25 [animation-duration:2.4s]">
          <span className="absolute -top-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-lime-300 shadow-[0_0_8px_rgba(163,230,53,0.9)]" />
        </div>
      </div>
      <p className="text-[11px] font-medium tracking-wide text-slate-400">
        {label} {progress > 0 ? `· ${Math.round(progress)}%` : ""}
      </p>
    </div>
  );
}

/* ---------- WebGL fallback ---------- */

function WebGLFallback() {
  return (
    <div className="flex h-full min-h-[360px] flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-lime-400/30 bg-lime-400/10">
        <MonitorOff className="h-6 w-6 text-lime-300" />
      </div>
      <div>
        <p className="font-display text-base font-semibold text-slate-100">3D view unavailable</p>
        <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
          Your browser or device does not expose WebGL, which this visualization needs to render. All analytics
          views (Overview, Distance, Velocity, Correlation, Explorer, Data Quality) remain fully available.
        </p>
      </div>
      <p className="rounded-lg border border-slate-700/40 bg-slate-900/60 px-3 py-2 text-[10.5px] text-slate-400">
        Tip: enable hardware acceleration in your browser settings, or use the Asteroid Explorer for the same data.
      </p>
    </div>
  );
}

/* ============================================================
   CosmicScene — the composed 3D experience
   ============================================================ */

export default function CosmicScene({ compact = false }: CosmicSceneProps) {
  const { records, meta } = useCosmicWatch();

  const [webglOk, setWebglOk] = useState<boolean | null>(null);
  // Explicit pause state only. The OS "reduce motion" preference no longer
  // forces a paused start — the scene always starts animating (per user request);
  // the preference still softens camera damping and star twinkle below.
  const [paused, setPaused] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [showTrajectories, setShowTrajectories] = useState(true);
  const [showLabels, setShowLabels] = useState(!compact);
  const [showAtmosphere, setShowAtmosphere] = useState(true);
  const [extras, setExtras] = useState<AsteroidRecord[]>([]);
  const [panelOpen, setPanelOpen] = useState(true);
  // render loop runs only while the scene is actually on screen — the compact
  // Overview panel otherwise kept the GPU busy while users scrolled analytics
  const [inView, setInView] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  // small screens start with the info panel closed to keep the scene visible
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 640) setPanelOpen(false);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.06 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const reducedMotion = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );
  const quality: "high" | "low" = useMemo(() => {
    if (typeof window === "undefined") return "high";
    const cores = navigator.hardwareConcurrency ?? 8;
    const mobile = window.innerWidth < 640 || /Mobi|Android/i.test(navigator.userAgent);
    return cores <= 4 || mobile ? "low" : "high";
  }, []);

  const sim = useRef({ t: 0, paused: false });
  const tickSim = useCallback((delta: number) => {
    const state = sim.current;
    if (!state.paused && delta < 0.2) state.t += delta; // clamp tab-switch jumps
  }, []);
  useEffect(() => {
    sim.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    setWebglOk(detectWebGL());
  }, []);

  /* scene population: N closest approaches + search-selected extras */
  const asteroids: SceneAsteroid[] = useMemo(() => {
    const base = pickSceneRecords(records, compact ? 14 : 26);
    const seen = new Set(base.map((r) => `${r.des}:${r.orbit_id}`));
    const extra = extras.filter((r) => !seen.has(`${r.des}:${r.orbit_id}`));
    return [...base, ...extra].map((r, i) => buildSceneAsteroid(r, i));
  }, [records, extras, compact]);

  const selectedIndex = useMemo(() => {
    if (!selectedKey) return -1;
    return asteroids.findIndex((a) => `${a.record.des}:${a.record.orbit_id}` === selectedKey);
  }, [asteroids, selectedKey]);

  const selected = selectedIndex >= 0 ? asteroids[selectedIndex] : null;

  /* closest + fastest for the mission panel */
  const mission = useMemo(() => {
    if (asteroids.length === 0) return { total: records.length, period: "—", closest: null, fastest: null };
    const closest = asteroids.reduce((m, a) => (a.record.dist < m.record.dist ? a : m), asteroids[0]);
    const fastest = asteroids.reduce((m, a) => (a.record.v_rel > m.record.v_rel ? a : m), asteroids[0]);
    return {
      total: records.length,
      period: meta ? `${meta.yearMin}–${meta.yearMax}` : "2024–2025",
      closest,
      fastest,
    };
  }, [asteroids, records.length, meta]);

  /* object registry for camera focus + label projection */
  const groupRefs = useRef(new Map<number, THREE.Group>());
  const labelEls = useRef(new Map<number, HTMLDivElement | null>());
  const focusRef = useRef<THREE.Group | null>(null);
  const registerRef = useCallback((index: number, obj: THREE.Group | null) => {
    if (obj) groupRefs.current.set(index, obj);
    else groupRefs.current.delete(index);
  }, []);
  useEffect(() => {
    focusRef.current = selectedIndex >= 0 ? groupRefs.current.get(selectedIndex) ?? null : null;
  }, [selectedIndex, asteroids]);

  const resetRef = useRef(false);
  const resetView = useCallback(() => {
    setSelectedKey(null);
    resetRef.current = true;
  }, []);

  /* idle auto-rotate — ON by default: the scene gently orbits when idle.
     Suppressed while an asteroid is focused (the camera follows it instead)
     and while the sim is paused; the user can still toggle it off. */
  const [autoRotate, setAutoRotate] = useState(true);

  /* search: focus an asteroid, pulling it into the scene if needed */
  const handleSearchSelect = useCallback(
    ({ des, orbit_id }: { des: string; orbit_id: number }) => {
      const key = `${des}:${orbit_id}`;
      setSelectedKey(key);
      const inScene = asteroids.some((a) => `${a.record.des}:${a.record.orbit_id}` === key);
      if (!inScene) {
        const rec = records.find((r) => r.des === des && r.orbit_id === orbit_id);
        if (rec) setExtras((prev) => [...prev.slice(-3), rec]); // keep ≤4 extras
      }
    },
    [asteroids, records]
  );

  /* fullscreen */
  const fullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  }, []);

  const allRecords = useMemo(
    () => records.map((r) => ({ des: r.des, fullname: r.fullname, dist: r.dist, orbit_id: r.orbit_id })),
    [records]
  );

  /* continuous 2024→2025 month timeline of first recorded approach per month */
  const timeline = useMemo<TimelineMonth[]>(() => {
    const first = new Map<string, AsteroidRecord>();
    const counts = new Map<string, number>();
    for (const r of records) {
      const k = r.cd.slice(0, 7);
      const prev = first.get(k);
      if (!prev || r.cd < prev.cd) first.set(k, r);
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    const y0 = meta?.yearMin ?? 2024;
    const y1 = meta?.yearMax ?? 2025;
    const months: TimelineMonth[] = [];
    for (let y = y0; y <= y1; y++) {
      for (let m = 1; m <= 12; m++) {
        const key = `${y}-${String(m).padStart(2, "0")}`;
        const rec = first.get(key);
        months.push({
          key,
          label: new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
          year: y,
          count: counts.get(key) ?? 0,
          des: rec?.des ?? "",
          orbitId: rec?.orbit_id ?? 0,
          day: rec ? Number(rec.cd.slice(8, 10)) : 0,
        });
      }
    }
    return months;
  }, [records, meta]);

  const handleSelectMonth = useCallback(
    (m: TimelineMonth) => {
      if (!m.des) return;
      handleSearchSelect({ des: m.des, orbit_id: m.orbitId });
    },
    [handleSearchSelect]
  );

  if (webglOk === false) return <WebGLFallback />;
  if (records.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden rounded-xl border border-slate-700/40 bg-transparent"
    >
      <Canvas
        dpr={quality === "high" ? [1, 1.75] : 1}
        frameloop={inView ? "always" : "never"}
        camera={{ fov: 42, position: [0, 1.55, 7], near: 0.05, far: 250 }}
        gl={{ alpha: true, antialias: quality === "high", powerPreference: "high-performance" }}
        onPointerMissed={() => setSelectedKey(null)}
        onCreated={({ gl }) => {
          // transparent clear — the page's CSS nebula + starfield shows through
          gl.setClearColor("#050812", 0);
        }}
      >
        <SimClock onTick={tickSim} />

        {/* lighting: warm sun camera-side so the viewed hemisphere is lit */}
        <directionalLight position={[2.5, 2.0, 6.5]} intensity={3.1} color="#fff3e0" />
        <ambientLight intensity={0.3} />
        <pointLight position={[-7, -2, -5]} intensity={0.5} color="#3b82f6" />

        <Stars
          radius={85}
          depth={38}
          count={quality === "high" ? 2200 : 900}
          factor={3}
          saturation={0}
          fade
          speed={reducedMotion ? 0 : 0.5}
        />

        <Suspense fallback={null}>
          <Earth sim={sim} atmosphere={showAtmosphere} clouds={quality === "high"} quality={quality} />
          <Trajectories asteroids={asteroids} selectedIndex={selectedIndex} visible={showTrajectories} />
          <Asteroids
            asteroids={asteroids}
            selectedIndex={selectedIndex}
            hoverIndex={hoverIndex}
            onSelect={(i) => setSelectedKey(`${asteroids[i].record.des}:${asteroids[i].record.orbit_id}`)}
            onHover={setHoverIndex}
            sim={sim}
            quality={quality}
            registerRef={registerRef}
          />
        </Suspense>

        <LabelSync asteroids={asteroids} groupRefs={groupRefs} labelEls={labelEls} />
        <ViewOffset
          enabled={Boolean(panelOpen || selected)}
          panelWidth={352}
        />
        <CameraRig
          focusRef={focusRef}
          resetRef={resetRef}
          reducedMotion={reducedMotion}
          enableZoom={!compact}
          autoRotate={autoRotate && !paused && !selected}
        />
      </Canvas>

      <LabelLayer
        asteroids={asteroids}
        labelEls={labelEls}
        showLabels={showLabels}
        selectedIndex={selectedIndex}
        hoverIndex={hoverIndex}
      />

      <SceneLoader label={compact ? "Loading 3D view" : "Preparing 3D Intelligence"} />

      <SceneOverlay
        compact={compact}
        paused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        onResetView={resetView}
        showTrajectories={showTrajectories}
        showLabels={showLabels}
        showAtmosphere={showAtmosphere}
        autoRotate={autoRotate}
        setAutoRotate={setAutoRotate}
        timeline={timeline}
        onSelectMonth={handleSelectMonth}
        setShowTrajectories={setShowTrajectories}
        setShowLabels={setShowLabels}
        setShowAtmosphere={setShowAtmosphere}
        selected={selected}
        onClosePanel={() => {
          setSelectedKey(null);
          setPanelOpen(false);
        }}
        mission={mission}
        allRecords={allRecords}
        onSearchSelect={handleSearchSelect}
        onFullscreen={fullscreen}
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((v) => !v)}
      />

      {/* scientific integrity caption */}
      <p className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t from-[#050812]/85 to-transparent px-4 pb-1 pt-5 text-center text-[9.5px] leading-snug text-slate-600">
        Schematic visualization · designations, dates, distances &amp; velocities are verified dataset values ·
        orbit paths &amp; asteroid positions are illustrative (radii log-compressed) · not a live tracking feed
      </p>
    </div>
  );
}
