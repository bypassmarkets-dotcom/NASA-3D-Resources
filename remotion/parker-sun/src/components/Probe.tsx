import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { Model } from "./Model";
import type { Vec3 } from "./Stage";
import { noise } from "./Sun";

const heatVertex = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const heatFragment = `
uniform float time; uniform float power; varying vec2 vUv;
${noise}
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float n = fbm(vec3(p * 3.2, time * 0.7)) * 0.65 + fbm(vec3(p * 9.0, time * 1.1)) * 0.4;
  float a = smoothstep(1.02, 0.35, r) * smoothstep(0.2, 0.95, n + (1.0 - r) * 0.28) * power;
  vec3 c = mix(vec3(0.85, 0.14, 0.02), vec3(1.0, 0.52, 0.16), a);
  gl_FragColor = vec4(c * a, a);
}`;

/** Invented glow over the sunlit face of the shield. */
const Heat: React.FC<{ time: number; power: number }> = ({ time, power }) => {
  const uniforms = useMemo(
    () => ({ time: { value: 0 }, power: { value: 0 } }),
    [],
  );
  uniforms.time.value = time;
  uniforms.power.value = power;
  return (
    <mesh position={[0, 0.04, -1.44]}>
      <planeGeometry args={[2.3, 2.3]} />
      <shaderMaterial
        vertexShader={heatVertex}
        fragmentShader={heatFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
};

const SHIELD = new THREE.Vector3(0, 0, -1);

/**
 * Parker Solar Probe with its body, not its long boom, centred on the origin.
 * `sun` is the direction of the sun: the heat shield always faces it, as in flight.
 */
export const Probe: React.FC<{
  sun: Vec3;
  position?: Vec3;
  scale?: number;
  roll?: number;
  /** Glow on the sunlit face */
  heat?: { time: number; power: number };
}> = ({ sun, position = [0, 0, 0], scale = 1, roll = 0, heat }) => {
  const [x, y, z] = sun;
  const turn = useMemo(
    () =>
      new THREE.Quaternion().setFromUnitVectors(
        SHIELD,
        new THREE.Vector3(x, y, z).normalize(),
      ),
    [x, y, z],
  );
  return (
    <group position={position} quaternion={turn} scale={scale}>
      <group rotation={[0, 0, roll]}>
        <group position={[0, 0, 1.6]}>
          <Model name="parker" size={6} />
        </group>
        {heat ? <Heat {...heat} /> : null}
      </group>
    </group>
  );
};

/** Streaks of solar wind flowing along +x inside its own group. */
export const Wind: React.FC<{
  time: number;
  speed: number;
  count?: number;
  length?: number;
  spread?: number;
  reach?: number;
  opacity?: number;
  color?: string;
}> = ({
  time,
  speed,
  count = 160,
  length = 1.6,
  spread = 9,
  reach = 30,
  opacity = 0.5,
  color = "#FFB265",
}) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      count,
    );
    m.frustumCulled = false;
    return m;
  }, [count, color, opacity]);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const r = (k: string) => random(`wind${k}${i}`);
    const pace = speed * (0.7 + r("v") * 0.6);
    const x = ((r("x") * reach + time * pace) % reach) - reach / 2;
    const thick = 0.006 + r("s") ** 3 * 0.022;
    matrix.makeScale(length * (0.4 + r("l")), thick, thick);
    matrix.setPosition(x, (r("y") - 0.5) * spread, (r("z") - 0.5) * spread);
    mesh.setMatrixAt(i, matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};
