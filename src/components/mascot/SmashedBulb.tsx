"use client";
/* eslint-disable react-hooks/immutability -- three.js frame loop: groups are mutated per frame by design */
import { useFrame } from "@react-three/fiber";
import { calmly } from "./SmashedSwitch";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BLOWS, RIP, ripSeconds } from "@/game/ui/rip";

// the glass of LightBulb.tsx, bottom to top, in the hand's units
const GLASS = [[0.14, 0], [0.16, 0.1], [0.24, 0.26], [0.34, 0.44], [0.38, 0.62], [0.35, 0.8], [0.25, 0.94], [0.12, 1.01], [0, 1.03]].map(([x, y]) => new THREE.Vector2(x, y));
/** Where the cracks cross the glass, from side to side of it: never at the same height next door. */
const CUTS = [[0, 2, 4, 6, 8], [0, 1, 3, 6, 8], [0, 2, 3, 5, 8], [0, 1, 4, 5, 8], [0, 3, 5, 7, 8], [0, 2, 5, 6, 8], [0, 1, 3, 5, 8]];
const SIDES = 7;
const GRAVITY = 11; // units/s²

const seeded = (seed: number) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

function build(lit: boolean) {
  const rnd = seeded(913);
  const glass = new THREE.MeshStandardMaterial({ roughness: 0.2, transparent: true, side: THREE.DoubleSide });
  glass.color.set(lit ? "#ffc83d" : "#b9bcc2");
  glass.emissive.set("#ffc83d");
  const spark = new THREE.MeshBasicMaterial({ color: "#ffe9b8" });
  const root = new THREE.Group();
  const edges = Array.from({ length: SIDES + 1 }, (_, i) => ((i + (i % SIDES ? rnd() * 0.7 - 0.35 : 0)) / SIDES) * Math.PI * 2);
  const shards = CUTS.flatMap((cuts, i) =>
    cuts.slice(1).map((b, row) => {
      const a = cuts[row], turn = edges[i], wide = edges[i + 1] - turn;
      // a curved piece of the glass, moved to its own middle so it tumbles about itself
      const geometry = new THREE.LatheGeometry(GLASS.slice(a, b + 1), 3, turn, wide);
      geometry.computeBoundingBox();
      const home = geometry.boundingBox!.getCenter(new THREE.Vector3());
      geometry.translate(-home.x, -home.y, -home.z);
      const mesh = new THREE.Mesh(geometry, glass);
      root.add(mesh);
      const push = 1 + rnd() * 2.4;
      const away = new THREE.Vector3(home.x, 0, home.z).normalize().multiplyScalar(push);
      // a jagged collar stays in the socket; the second blow already takes a few pieces
      const stays = row === 0 && i % 3 !== 1;
      const early = row > 1 && rnd() < 0.2;
      return { mesh, home, loose: rnd() * 0.05, from: stays ? Infinity : early ? BLOWS[1] : RIP + rnd() * 0.03, v: away.setY(0.8 + rnd() * 2.2), spin: [(rnd() - 0.5) * 20, (rnd() - 0.5) * 20, (rnd() - 0.5) * 20] as const };
    }),
  );
  const bit = new THREE.BoxGeometry(1, 1, 1);
  const sparks = ([[BLOWS[1], 8, 2.2], [RIP, 26, 3.8], [RIP + 0.45, 6, 1.6], [RIP + 0.8, 7, 1.6], [RIP + 1.2, 5, 1.4]] as const).flatMap(([at, n, force]) =>
    Array.from({ length: n }, () => {
      const mesh = new THREE.Mesh(bit, spark);
      root.add(mesh);
      const a = rnd() * Math.PI * 2, f = force * (0.3 + rnd());
      return { mesh, at: at + rnd() * 0.05, life: 0.2 + rnd() * 0.4, v: new THREE.Vector3(Math.cos(a) * f, Math.sin(a) * f + force * 0.4, rnd() * 1.4) };
    }),
  );
  const dispose = () => {
    for (const { mesh } of [...shards, ...sparks]) mesh.geometry.dispose();
    glass.dispose();
    spark.dispose();
  };
  return { root, shards, sparks, glass, dispose };
}

/**
 * The bulb's glass while Bobby smashes it, on phones: goes where LightBulb draws its own glass and
 * takes its place from the first blow on. It cracks, loses a few pieces, and bursts; the pieces fall
 * from where his hand was, a jagged collar stays in the socket and the bare filament sputters.
 */
export function SmashedBulb({ lit }: { lit: boolean }) {
  const holder = useRef<THREE.Group>(null);
  const parts = useRef<ReturnType<typeof build> | null>(null);
  const scratch = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), back: new THREE.Matrix4(), turn: new THREE.Quaternion(), e: new THREE.Euler() }), []);
  /** Where the hand was at each blow that lets something go: what falls no longer follows it. */
  const left = useRef(new Map<number, THREE.Matrix4>());

  useEffect(() => {
    const drops = left.current;
    return () => {
      parts.current?.root.removeFromParent();
      parts.current?.dispose();
      parts.current = null;
      drops.clear();
    };
  }, []);

  useFrame(({ invalidate }) => {
    const t = calmly(ripSeconds());
    const at = holder.current;
    if (!at) return;
    at.visible = t >= BLOWS[0];
    if (!at.visible) return;
    if (!parts.current) {
      parts.current = build(lit);
      at.add(parts.current.root);
    }
    const { p, q, s, back, turn, e } = scratch;
    at.updateWorldMatrix(true, false);
    for (const blow of [BLOWS[1], RIP]) if (t >= blow && !left.current.has(blow)) left.current.set(blow, at.matrixWorld.clone());
    back.copy(at.matrixWorld).invert();

    // the light gives up in jumps, never in a fade
    const alive = !lit || t > RIP ? 0 : t < BLOWS[1] ? (Math.sin(t * 47) > -0.2 ? 0.9 : 0.35) : Math.sin(t * 61) > 0.45 ? 0.7 : 0.12;
    parts.current.glass.emissiveIntensity = 0.55 * alive;
    parts.current.glass.opacity = 0.62 + 0.3 * alive;

    /** Puts something let go at `blow` where it would be in the world, `x` away from the bulb's foot. */
    const drop = (mesh: THREE.Mesh, blow: number, home: THREE.Vector3 | null, v: THREE.Vector3, age: number, gravity: number) => {
      left.current.get(blow)!.decompose(p, q, s);
      mesh.position.copy(home ?? mesh.position.set(0, 0.4, 0)).multiply(s).applyQuaternion(q).add(p);
      mesh.position.x += v.x * age * s.x;
      mesh.position.y += (v.y * age - (gravity * age * age) / 2) * s.y;
      mesh.position.z += v.z * age * s.z;
      mesh.position.applyMatrix4(back);
    };
    for (const g of parts.current.shards) {
      const age = t - g.from;
      const cracked = (t < BLOWS[1] ? 0.985 : 0.96) - g.loose;
      if (age <= 0) {
        g.mesh.position.copy(g.home);
        g.mesh.rotation.set(0, 0, 0);
        g.mesh.scale.setScalar(cracked);
        continue;
      }
      drop(g.mesh, g.from < RIP ? BLOWS[1] : RIP, g.home, g.v, age, GRAVITY);
      g.mesh.quaternion.setFromEuler(e.set(g.spin[0] * age, g.spin[1] * age, g.spin[2] * age));
      // his canvas is a small box: they are gone before they reach its edge
      g.mesh.scale.setScalar(cracked * Math.max(0.001, 1 - Math.max(0, age - 0.28) / 0.4));
      g.mesh.visible = age < 0.68;
    }
    at.getWorldQuaternion(turn).invert();
    for (const k of parts.current.sparks) {
      const age = t - k.at;
      k.mesh.visible = age > 0 && age < k.life;
      if (!k.mesh.visible) continue;
      drop(k.mesh, k.at < RIP ? BLOWS[1] : RIP, null, k.v, age, 7);
      // after the burst they come from the filament, wherever his hand is by then
      if (k.at > RIP + 0.2) k.mesh.position.set(k.v.x * age, 0.42 + k.v.y * age - 3.5 * age * age, k.v.z * age);
      k.mesh.quaternion.setFromEuler(e.set(0, 0, Math.atan2(k.v.y - 7 * age, k.v.x))).premultiply(turn);
      const fade = 1 - age / k.life;
      k.mesh.scale.set(0.03 + 0.12 * fade, 0.012 + 0.02 * fade, 0.02);
    }
    invalidate();
  });

  return <group ref={holder} visible={false} />;
}
