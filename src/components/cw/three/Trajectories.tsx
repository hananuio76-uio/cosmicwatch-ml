"use client";

import { useMemo } from "react";
import { Line } from "@react-three/drei";
import { ACCENT_HEX, orbitPoint, type SceneAsteroid } from "@/lib/cw/scene";

const SEGMENTS = 160;

function OrbitLine({
  asteroid,
  selected,
  visible,
}: {
  asteroid: SceneAsteroid;
  selected: boolean;
  visible: boolean;
}) {
  const points = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i < SEGMENTS; i++) {
      pts.push(orbitPoint(asteroid.orbit, (i / SEGMENTS) * Math.PI * 2));
    }
    return pts;
  }, [asteroid.orbit]);

  const color = ACCENT_HEX[asteroid.accent];

  return (
    <Line
      points={points}
      color={color}
      lineWidth={selected ? 2.4 : 1.1}
      dashed
      dashScale={selected ? 3.4 : 4.4}
      dashSize={0.16}
      gapSize={0.1}
      transparent
      opacity={visible ? (selected ? 0.95 : 0.34) : 0.045}
      visible={visible || selected}
    />
  );
}

export function Trajectories({
  asteroids,
  selectedIndex,
  visible,
}: {
  asteroids: SceneAsteroid[];
  selectedIndex: number;
  visible: boolean;
}) {
  return (
    <group>
      {asteroids.map((a, i) => (
        <OrbitLine key={`${a.record.des}-${a.record.orbit_id}-${i}`} asteroid={a} selected={i === selectedIndex} visible={visible} />
      ))}
    </group>
  );
}
