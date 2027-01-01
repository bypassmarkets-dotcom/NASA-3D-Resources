import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";

/** Stars on a far shell. `drift` moves them down, `stretch` turns them into speed streaks. */
export const Stars: React.FC<{
  count?: number;
  drift?: number;
  stretch?: number;
  seed?: string;
}> = ({ count = 500, drift = 0, stretch = 1, seed = "stars" }) => {
  const stars = useMemo(
    () =>
      new Array(count).fill(0).map((_, i) => {
        const r = (k: string) => random(`${seed}-${k}-${i}`);
        return {
          x: (r("x") - 0.5) * 90,
          y: r("y") * 110,
          z: -60 - r("z") * 40,
          size: 0.04 + r("s") ** 4 * 0.17,
          light: 0.35 + r("l") * 0.65,
        };
      }),
    [count, seed],
  );
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 8),
      new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }),
      count,
    );
    m.frustumCulled = false;
    stars.forEach((s, i) => {
      m.setColorAt(i, new THREE.Color(s.light, s.light, s.light * 1.05));
    });
    return m;
  }, [count, stars]);

  const matrix = new THREE.Matrix4();
  stars.forEach((s, i) => {
    const y = ((((s.y - drift) % 110) + 110) % 110) - 55;
    matrix.makeScale(s.size / stretch ** 0.45, s.size * stretch, s.size);
    matrix.setPosition(s.x, y, s.z);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};
