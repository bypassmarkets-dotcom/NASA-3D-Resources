import React, { useMemo } from "react";
import * as THREE from "three";
import { UNIT } from "./Film";

export type Dot = { x: number; y: number; r: number; color: THREE.Color };

/** Many round dots placed in screen pixels, for the camera at z = 12 with a 32° lens. */
export const Dots: React.FC<{ dots: Dot[]; z?: number }> = ({
  dots,
  z = 0,
}) => {
  const count = dots.length;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 14),
      new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }),
      count,
    );
    m.frustumCulled = false;
    return m;
  }, [count]);
  const matrix = new THREE.Matrix4();
  dots.forEach((d, i) => {
    matrix.makeScale(d.r / UNIT, d.r / UNIT, 1);
    matrix.setPosition((d.x - 540) / UNIT, (960 - d.y) / UNIT, z);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, d.color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return <primitive object={mesh} />;
};
