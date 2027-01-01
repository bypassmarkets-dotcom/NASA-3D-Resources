import React, { useMemo } from "react";
import * as THREE from "three";

export const noise = `
float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }`;

const surfaceVertex = `
varying vec3 vO; varying vec3 vN; varying vec3 vP;
void main() {
  vO = normalize(position); vN = normalize(normalMatrix * normal);
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  vP = p.xyz; gl_Position = projectionMatrix * p;
}`;
const surfaceFragment = `
uniform float time; varying vec3 vO; varying vec3 vN; varying vec3 vP;
${noise}
void main() {
  vec3 q = vO * 9.0;
  vec3 warp = vec3(fbm(q + time * 0.10), fbm(q + 11.0 - time * 0.08), fbm(q + 23.0));
  float big = fbm(q * 0.6 + warp * 2.2);
  float fine = fbm(vO * 60.0 + warp * 5.0 + time * 0.25);
  float h = big * 0.65 + fine * 0.5;
  float mu = max(dot(normalize(vN), normalize(-vP)), 0.0);
  vec3 c = mix(vec3(0.50, 0.07, 0.01), vec3(1.0, 0.36, 0.05), smoothstep(0.32, 0.56, h));
  c = mix(c, vec3(1.0, 0.80, 0.38), smoothstep(0.56, 0.78, h));
  c *= mix(0.55, 1.1, pow(mu, 0.5));
  c += vec3(1.0, 0.42, 0.10) * pow(1.0 - mu, 4.0) * 0.9;
  gl_FragColor = vec4(c, 1.0);
}`;

// The glow faces the camera and is scaled to the limb as perspective shows it,
// so it meets the edge of the sphere at any distance.
const glowVertex = `
uniform float radius; varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 c = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 n = normalize(-c);
  vec3 u = normalize(cross(vec3(0.0, 1.0, 0.0), n));
  vec3 v = cross(n, u);
  float q = radius / length(c);
  float limb = 1.0 / sqrt(max(1.0 - q * q, 0.05));
  gl_Position = projectionMatrix * vec4(c + (u * position.x + v * position.y) * limb, 1.0);
}`;

const glowFragment = `
uniform float time; varying vec2 vUv;
${noise}
void main() {
  vec2 p = (vUv - 0.5) * 6.0; // sun radius = 1
  float r = length(p);
  vec2 d = p / max(r, 0.001);
  float rays = fbm(vec3(d * 5.0, r * 0.5 - time * 0.16)) * 0.7 + fbm(vec3(d * 16.0, r * 0.3 - time * 0.22)) * 0.45;
  float fall = exp(-(r - 1.0) * 2.5) * smoothstep(3.0, 1.9, r);
  float a = fall * (0.28 + rays * 1.1) * step(0.9, r);
  vec3 c = mix(vec3(1.0, 0.25, 0.04), vec3(1.0, 0.66, 0.28), clamp(a, 0.0, 1.0));
  gl_FragColor = vec4(c * a, a);
}`;

/**
 * A shader material whose uniforms are written directly. React Three Fiber copies a `uniforms`
 * prop once, so changing that object later would leave the picture frozen during a full render.
 */
export const useShader = (
  parameters: () => THREE.ShaderMaterialParameters,
  values: Record<string, number>,
) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        ...parameters(),
        uniforms: Object.fromEntries(
          Object.keys(values).map((key) => [key, { value: 0 }]),
        ),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  for (const [key, value] of Object.entries(values)) {
    material.uniforms[key].value = value;
  }
  return material;
};

/** Invented sun: a shaded sphere with a streaming corona around it. Driven only by `time`. */
export const Sun: React.FC<{
  radius: number;
  time: number;
  position?: [number, number, number];
}> = ({ radius, time, position = [0, 0, 0] }) => {
  const glow = useShader(
    () => ({
      vertexShader: glowVertex,
      fragmentShader: glowFragment,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
    { time, radius },
  );
  const surface = useShader(
    () => ({ vertexShader: surfaceVertex, fragmentShader: surfaceFragment }),
    { time },
  );
  return (
    <group position={position}>
      {/* Drawn first and not as "transparent", so that the sphere covers it */}
      <mesh renderOrder={-1} frustumCulled={false} material={glow}>
        <planeGeometry args={[radius * 6, radius * 6]} />
      </mesh>
      <mesh material={surface}>
        <sphereGeometry args={[radius, 160, 120]} />
      </mesh>
    </group>
  );
};
