"use client";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BLOWS, ripSeconds } from "@/game/ui/rip";
import { bulbLight } from "./bulb-light";
import { SmashedBulb } from "./SmashedBulb";

// the 3D bulb in Bobby's hand on phones; the numbers are units from the hand
const GLASS: [number, number][] = [[0.14, 0], [0.16, 0.1], [0.24, 0.26], [0.34, 0.44], [0.38, 0.62], [0.35, 0.8], [0.25, 0.94], [0.12, 1.01], [0, 1.03]];
const OFF = new THREE.Color("#b9bcc2");
const ON = new THREE.Color("#ffc83d"); // --room-yellow
const WIRE_OFF = new THREE.Color("#55565c");
const WIRE_ON = new THREE.Color("#fff4dc"); // --room-bulb-lit

function useHalo() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,200,61,0.75)");
    r.addColorStop(0.45, "rgba(255,200,61,0.28)");
    r.addColorStop(1, "rgba(255,200,61,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

/** Lit in the light theme, off in the dark one. It catches with one blink, like a real bulb. */
export function LightBulb({ lit, still }: { lit: boolean; still: boolean }) {
  const glass = useRef<THREE.MeshStandardMaterial>(null);
  const wire = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.MeshBasicMaterial>(null);
  const whole = useRef<THREE.Group>(null);
  const change = useRef({ lit, at: -Infinity });
  const halotex = useHalo();
  const profile = useMemo(() => GLASS.map(([x, y]) => new THREE.Vector2(x, y)), []);
  const filament = useMemo(() => new THREE.CatmullRomCurve3([[-0.07, 0], [-0.13, 0.42], [-0.05, 0.5], [0, 0.4], [0.05, 0.5], [0.13, 0.42], [0.07, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0))), []);

  useFrame(() => {
    const now = performance.now();
    // from the first blow of the game's opening on, SmashedBulb draws the glass
    if (whole.current) whole.current.visible = ripSeconds() < BLOWS[0];
    if (change.current.lit !== lit) change.current = { lit, at: now };
    const k = bulbLight(lit, still ? Infinity : now - change.current.at);
    if (!glass.current || !wire.current || !halo.current) return;
    glass.current.color.lerpColors(OFF, ON, k);
    glass.current.emissive.copy(ON).multiplyScalar(0.55 * k);
    glass.current.opacity = 0.5 + 0.42 * k;
    wire.current.color.lerpColors(WIRE_OFF, WIRE_ON, k);
    halo.current.opacity = k;
  });

  return (
    <group position={[0, 0.34, 0]} rotation-z={-0.06}>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.145, 0.12, 0.24, 20]} />
        <meshStandardMaterial color="#8b8c93" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh>
        <tubeGeometry args={[filament, 32, 0.018, 6]} />
        <meshBasicMaterial ref={wire} />
      </mesh>
      <SmashedBulb lit={lit} />
      <group ref={whole}>
      <mesh position={[0, 0.58, -0.3]}>
        <planeGeometry args={[1.9, 1.9]} />
        <meshBasicMaterial ref={halo} map={halotex} transparent depthWrite={false} />
      </mesh>
      <mesh>
        <latheGeometry args={[profile, 28]} />
        <meshStandardMaterial ref={glass} roughness={0.2} transparent depthWrite={false} />
      </mesh>
      {/* the window reflected on the glass */}
      <mesh position={[-0.15, 0.72, 0.3]} rotation-z={0.5} scale={[0.045, 0.12, 0.02]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#fafaf9" transparent opacity={0.8} depthWrite={false} />
      </mesh>
      </group>
    </group>
  );
}
