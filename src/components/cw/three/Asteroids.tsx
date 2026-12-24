"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { orbitPoint, type SceneAsteroid } from "@/lib/cw/scene";
import type { SimRef } from "./sim";

/* ---------- irregular rock geometry (displaced icosahedron) ---------- */

function makeRockGeometry(radius: number, seed: number, detail: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  const rnd = mulberry32(seed);
  // three low-frequency random "noise" axes give a lumpy potato shape
  const f1 = 1.6 + rnd() * 1.4;
  const f2 = 2.4 + rnd() * 2.2;
  const f3 = 3.6 + rnd() * 2.6;
  const amp = radius * 0.22;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * f1 + rnd01(seed)) * 0.45 +
      Math.sin(v.y * f2 + v.z * f2 * 0.7) * 0.35 +
      Math.cos(v.z * f3 - v.x * f1 * 0.6) * 0.2;
    const scale = 1 + (n / 1.0) * (amp / radius);
    v.multiplyScalar(scale);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rnd01(seed: number) {
  return mulberry32(seed ^ 0x9e3779b9)();
}

/* ---------- a single asteroid ---------- */

interface AsteroidProps {
  asteroid: SceneAsteroid;
  index: number;
  selected: boolean;
  hovered: boolean;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
  sim: SimRef;
  detail: number;
  registerRef: (index: number, obj: THREE.Group | null) => void;
}

function Asteroid({
  asteroid,
  index,
  selected,
  hovered,
  onSelect,
  onHover,
  sim,
  detail,
  registerRef,
}: AsteroidProps) {
  const groupRef = useRef<THREE.Group>(null);
  const rockRef = useRef<THREE.Mesh>(null);

  // register the MOVING group so the camera rig + label layer can track it
  useEffect(() => {
    registerRef(index, groupRef.current);
    return () => registerRef(index, null);
  }, [index, registerRef]);

  const geometry = useMemo(
    () => makeRockGeometry(asteroid.radius, 1000 + index * 77, detail),
    [asteroid.radius, index, detail]
  );

  const seedSpin = useMemo(() => {
    const r = mulberry32(9000 + index * 13);
    return { rx: r() * 0.9, ry: 0.4 + r() * 1.1, tilt: (r() - 0.5) * 0.9 };
  }, [index]);

  useFrame(() => {
    const state = sim.current;
    const g = groupRef.current;
    if (g) {
      const u = asteroid.orbit.phase + asteroid.orbit.omega * state.t;
      const p = orbitPoint(asteroid.orbit, u);
      g.position.set(p[0], p[1], p[2]);
    }
    const rock = rockRef.current;
    if (rock && !state.paused) {
      rock.rotation.x = seedSpin.rx + state.t * 0.12;
      rock.rotation.y = seedSpin.ry + state.t * 0.21;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(index);
  };

  return (
    <group>
      <group ref={groupRef}>
        <mesh
          ref={rockRef}
          geometry={geometry}
          onClick={handleClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(index);
          }}
          onPointerOut={() => onHover(null)}
          rotation-z={seedSpin.tilt}
        >
          <meshStandardMaterial
            color={asteroid.rockColor}
            roughness={0.96}
            metalness={0.04}
            flatShading
            emissive={selected ? "#20c968" : hovered ? "#164e63" : "#000000"}
            emissiveIntensity={selected ? 0.55 : hovered ? 0.3 : 0}
          />
        </mesh>

        {/* selected marker ring */}
        {selected && (
          <mesh rotation={[Math.PI / 2.4, 0.4, 0]}>
            <torusGeometry args={[asteroid.radius + 0.085, 0.006, 8, 48]} />
            <meshBasicMaterial color="#20c968" transparent opacity={0.85} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/* ---------- all asteroids ---------- */

export function Asteroids({
  asteroids,
  selectedIndex,
  hoverIndex,
  onSelect,
  onHover,
  sim,
  quality,
  registerRef,
}: {
  asteroids: SceneAsteroid[];
  selectedIndex: number;
  hoverIndex: number | null;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
  sim: SimRef;
  quality: "high" | "low";
  registerRef: (index: number, obj: THREE.Group | null) => void;
}) {
  return (
    <group>
      {asteroids.map((a, i) => (
        <Asteroid
          key={`${a.record.des}-${a.record.orbit_id}-${i}`}
          asteroid={a}
          index={i}
          selected={i === selectedIndex}
          hovered={i === hoverIndex}
          onSelect={onSelect}
          onHover={onHover}
          sim={sim}
          detail={quality === "high" ? 2 : 1}
          registerRef={registerRef}
        />
      ))}
    </group>
  );
}
