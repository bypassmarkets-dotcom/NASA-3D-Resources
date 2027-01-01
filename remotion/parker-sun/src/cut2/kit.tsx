import React from "react";
import { interpolate } from "remotion";
import * as THREE from "three";
import type { Vec3 } from "../components/Stage";
import { clamp, theme } from "../theme";

export const COLD = "#9CC4FF";

export type View = { position: Vec3; target: Vec3; fov: number };

/** Where a 3D point lands on the 1080×1920 frame, so that type can hold on to it. */
export const project = (point: Vec3, view: View) => {
  const camera = new THREE.PerspectiveCamera(view.fov, 1080 / 1920, 0.05, 400);
  camera.position.set(...view.position);
  camera.lookAt(...view.target);
  camera.updateMatrixWorld();
  const p = new THREE.Vector3(...point).project(camera);
  return { x: (p.x + 1) * 540, y: (1 - p.y) * 960 };
};

type Ease = (t: number) => number;
/** Value moving from `a` to `b` between two frames. */
export const move = (
  frame: number,
  [from, to]: [number, number],
  [a, b]: [number, number],
  easing: Ease = theme.ease.inOut,
) => interpolate(frame, [from, to], [a, b], { ...clamp, easing });

export const Words: React.FC<{
  children: React.ReactNode;
  x?: number;
  y: number;
  size: number;
  color?: string;
  opacity?: number;
  align?: "left" | "center";
}> = ({
  children,
  x = 84,
  y,
  size,
  color = theme.colors.text,
  opacity = 1,
  align = "left",
}) => (
  <div
    style={{
      position: "absolute",
      left: align === "center" ? 0 : x,
      width: align === "center" ? 1080 : undefined,
      textAlign: align,
      top: y,
      fontSize: size,
      fontWeight: 500,
      lineHeight: 1.4,
      whiteSpace: "nowrap",
      color,
      opacity,
      textShadow: "0 2px 26px rgba(4,6,11,0.85)",
    }}
  >
    {children}
  </div>
);
