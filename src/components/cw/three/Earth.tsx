"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import * as THREE from "three";
import type { SimRef } from "./sim";

/* ---------- Fresnel atmosphere shader (rim glow) ---------- */

const ATMO_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const ATMO_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uColor2;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    // rim = 1 where surface is grazing the view, 0 facing camera
    float rim = 1.0 - abs(dot(vNormal, vView));
    rim = pow(rim, 3.2);
    vec3 col = mix(uColor, uColor2, rim);
    gl_FragColor = vec4(col, rim * uIntensity);
  }
`;

export function Atmosphere({ visible }: { visible: boolean }) {
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color("#6bcbff") },
      uColor2: { value: new THREE.Color("#9474ff") },
      uIntensity: { value: 0.95 },
    }),
    []
  );
  return (
    <mesh visible={visible} scale={1.085}>
      <sphereGeometry args={[EARTH_GEOMETRY_R, 48, 48]} />
      <shaderMaterial
        vertexShader={ATMO_VERTEX}
        fragmentShader={ATMO_FRAGMENT}
        uniforms={uniforms}
        transparent
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

export const EARTH_GEOMETRY_R = 1;

interface EarthProps {
  sim: SimRef;
  atmosphere: boolean;
  clouds: boolean;
  quality: "high" | "low";
}

export function Earth({ sim, atmosphere, clouds, quality }: EarthProps) {
  const earthRef = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);
  // accumulated spin angle — delta-driven for perfectly smooth motion
  const spinRef = useRef(0);

  const loadedTextures = useLoader(THREE.TextureLoader, [
    "/textures/earth-blue-marble.jpg",
    "/textures/earth-night.jpg",
    "/textures/earth-topology.png",
    "/textures/earth-clouds.png",
  ]);
  const [dayMap, nightMap, topoMap, cloudMap] = loadedTextures;
  const texturesRef = useRef(loadedTextures);

  useEffect(() => {
    texturesRef.current = loadedTextures;
    const [day, night, topo, cloud] = texturesRef.current;
    for (const t of [day, night, topo, cloud]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    }
    topo.colorSpace = THREE.NoColorSpace;
  }, [loadedTextures]);

  const segments = quality === "high" ? 64 : 40;

  // 23.4° axial tilt — the Earth spins around a tilted axis like the real planet
  const TILT = (23.4 * Math.PI) / 180;

  useFrame((_, delta) => {
    if (sim.current.paused) return;
    // clamp huge deltas (tab switches) so rotation never jumps
    const d = Math.min(delta, 0.1);
    spinRef.current += d * 0.028;
    if (earthRef.current) earthRef.current.rotation.y = spinRef.current;
    if (cloudRef.current) cloudRef.current.rotation.y = spinRef.current * 1.24;
  });

  return (
    <group rotation={[0, 0, -TILT]}>
      <mesh ref={earthRef}>
        <sphereGeometry args={[EARTH_GEOMETRY_R, segments, segments]} />
        <meshStandardMaterial
          map={dayMap}
          bumpMap={topoMap}
          bumpScale={0.85}
          emissiveMap={nightMap}
          emissive={"#ffc98a"}
          emissiveIntensity={0.55}
          roughness={0.92}
          metalness={0.02}
        />
      </mesh>
      {clouds && (
        <mesh ref={cloudRef} scale={1.014}>
          <sphereGeometry args={[EARTH_GEOMETRY_R, segments / 2, segments / 2]} />
          <meshStandardMaterial
            map={cloudMap}
            transparent
            opacity={0.42}
            depthWrite={false}
            roughness={1}
          />
        </mesh>
      )}
      <Atmosphere visible={atmosphere} />
    </group>
  );
}
