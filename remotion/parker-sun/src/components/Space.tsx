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

const vertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const noise = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  return vnoise(p) * 0.55 + vnoise(p * 2.1) * 0.3 + vnoise(p * 4.3) * 0.15;
}`;

const flame = `
uniform float time;
uniform float power;
varying vec2 vUv;
${noise}
void main() {
  float d = 1.0 - vUv.y;
  float x = (vUv.x - 0.5) * 2.0;
  float w = mix(0.66, 0.9, pow(d, 0.7));
  float n = fbm(vec2(x * 3.0, d * 5.0 + time * 7.0));
  float edge = 1.0 - smoothstep(w * 0.25, w, abs(x) + (n - 0.5) * 0.45 * d);
  float fade = pow(1.0 - d, 1.5) * (0.75 + n * 0.5);
  float a = edge * fade * power;
  vec3 c = mix(vec3(1.0, 0.27, 0.04), vec3(1.0, 0.68, 0.25), smoothstep(0.1, 0.55, a));
  c = mix(c, vec3(1.0, 0.96, 0.86), smoothstep(0.5, 0.95, a));
  gl_FragColor = vec4(c * a * 1.6, a);
}`;

/** Exhaust plume on a camera-facing plane. Its top edge sits at the group origin. */
export const Flame: React.FC<{
  time: number;
  power: number;
  width: number;
  length: number;
  rotationY?: number;
}> = ({ time, power, width, length, rotationY = 0 }) => {
  const uniforms = useMemo(
    () => ({ time: { value: 0 }, power: { value: 1 } }),
    [],
  );
  uniforms.time.value = time;
  uniforms.power.value = power;
  return (
    <mesh position={[0, -length / 2, 0]} rotation={[0, rotationY, 0]}>
      <planeGeometry args={[width, length]} />
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={flame}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
};
