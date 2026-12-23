"use client";
/* eslint-disable react-hooks/immutability -- three.js frame loop: camera, groups and shared refs are mutated per frame by design */
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type MutableRefObject, type RefObject } from "react";
import * as THREE from "three";
import { BOX, forgive } from "./phone";
import { PPU } from "./ppu";
import type { Throw } from "./throw";
import { BOBBY_HOME, CAM_Z, RADIUS, type Anchor, type Layout } from "./ViewRig";

type Props = { anchor: MutableRefObject<Anchor>; root: RefObject<THREE.Group | null>; th: MutableRefObject<Throw>; layout: MutableRefObject<Layout> };

/**
 * The phone's ViewRig: a small canvas that never changes size, in a box fixed to the screen. At home
 * nothing moves it, so scrolling and the browser's bar are the browser's own business and he cannot
 * lag behind them or jump. A throw moves the box, never the drawing inside it. It runs after the
 * scene's frame, so the box and the camera are where that frame left him.
 */
export function PhoneRig({ anchor, root, th, layout }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;

  const floor = useRef(0); // px, where a throw lands: the edge on show when he left home

  // the lens is the desktop's: in front of him, shifted to his spot in the box
  useEffect(() => {
    const px = BOX.x + 0.45 * PPU, py = BOX.y - 0.3 * PPU;
    const w = 2 * Math.max(px, BOX.w - px), h = 2 * Math.max(py, BOX.h - py);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / (2 * PPU * CAM_Z)));
    camera.aspect = w / h;
    camera.setViewOffset(w, h, w / 2 - px, h / 2 - py, BOX.w, BOX.h);
    camera.updateProjectionMatrix();
  }, [camera]);

  useFrame(() => {
    const L = layout.current;
    const f = th.current;
    if (!L.phone) return;
    const rootX = anchor.current.x / PPU, rootY = -anchor.current.y / PPU - 0.35;
    root.current?.position.set(rootX, rootY, 0);
    const bx = rootX + BOBBY_HOME.x, by = rootY + BOBBY_HOME.y;
    L.rootX = rootX;
    L.rootY = rootY;
    L.bounds.left = RADIUS - bx;
    L.bounds.right = L.phone.w / PPU - RADIUS - bx;
    // with the browser's bar away the screen ends lower than the room: he bounced on thin air
    floor.current = f.mode === "home" ? 0 : floor.current || Math.max(L.phone.h, window.innerHeight);
    L.bounds.top = -RADIUS - by;
    L.bounds.floor = -(floor.current || L.phone.h) / PPU + RADIUS - by;
    camera.position.set(bx + f.x + 0.45, by + f.y + 0.3, CAM_Z);
    L.phone.box.style.transform = `translate3d(${f.x * PPU}px, ${-f.y * PPU}px, 0)`;
  });
  return null;
}

/** Screen point → his canvas, wherever the box is, without measuring the page. */
export function phonePointer(layout: MutableRefObject<Layout>, th: MutableRefObject<Throw>) {
  return (event: { clientX: number; clientY: number }, state: { pointer: THREE.Vector2; raycaster: THREE.Raycaster; camera: THREE.Camera }) => {
    const L = layout.current;
    const f = th.current;
    const [dx, dy] = forgive(event.clientX / PPU - (L.rootX + BOBBY_HOME.x + f.x), -event.clientY / PPU - (L.rootY + BOBBY_HOME.y + f.y), L.stroking);
    state.pointer.set(((BOX.x + dx * PPU) / BOX.w) * 2 - 1, 1 - ((BOX.y - dy * PPU) / BOX.h) * 2);
    state.raycaster.setFromCamera(state.pointer, state.camera);
  };
}
