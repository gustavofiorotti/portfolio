"use client";
import { useMemo } from "react";
import * as THREE from "three";

/** The soft round shadow under Bobby, drawn once into a small canvas texture. */
export function useShadowTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(10,10,12,0.3)");
    grd.addColorStop(1, "rgba(10,10,12,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
}
