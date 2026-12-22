"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { coatGeometry, furFragment, furVertex, skinFragment, skinVertex } from "./gufi-coat";

type Props = {
  radius: number;
  /** Strands over the whole ball (the frame rate changes it, gufi-frame.ts). */
  count: number;
  length: number;
  width: number;
  color: string;
  rimColor: string;
  /** Length of the fur on the face, as a share of the rest. */
  faceTrim: number;
  seed: number;
  /** No fur grows below this height (unit sphere): it is under the page's edge. */
  minY: number;
  /** Reduced motion: the coat stops swaying. */
  still: boolean;
};

/** The footer Gufi's ball and fur (gufi-coat.ts). */
export function GufiCoat({ radius, count, length, width, color, rimColor, faceTrim, seed, minY, still }: Props) {
  const fur = useRef<THREE.ShaderMaterial>(null);
  const geo = useMemo(() => coatGeometry(count, seed, minY), [count, seed, minY]);
  // R3F does not dispose a geometry passed as a prop when it is swapped, so the old one's GPU buffers
  // are freed here
  useEffect(() => () => geo.dispose(), [geo]);
  const uniforms = useMemo(() => {
    const base = new THREE.Color(color);
    return {
      uRadius: { value: radius },
      uLength: { value: length },
      uWidth: { value: width },
      uTime: { value: 0 },
      uFaceTrim: { value: faceTrim },
      uColor: { value: base },
      uTipColor: { value: base.clone().lerp(new THREE.Color("#fafaf9"), 0.06) },
      uRimColor: { value: new THREE.Color(rimColor) },
    };
  }, [radius, length, width, faceTrim, color, rimColor]);
  // the uniforms prop is copied on mount, so the time goes to the material's own
  useFrame((state) => {
    if (fur.current && !still) fur.current.uniforms.uTime.value = state.clock.elapsedTime;
  });
  return (
    <>
      <mesh>
        <sphereGeometry args={[radius * 1.005, 40, 28]} />
        <shaderMaterial vertexShader={skinVertex} fragmentShader={skinFragment} uniforms={uniforms} />
      </mesh>
      <mesh geometry={geo} frustumCulled={false} raycast={() => null}>
        <shaderMaterial ref={fur} vertexShader={furVertex} fragmentShader={furFragment} uniforms={uniforms} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}
