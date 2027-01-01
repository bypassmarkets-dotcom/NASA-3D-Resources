import { useLoader } from "@react-three/fiber";
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Img, random, staticFile } from "remotion";
import * as THREE from "three";
import {
  at,
  EndCard,
  Path3D,
  Tag,
  UNIT,
  useClipTime,
  type Scene,
} from "../components/Film";
import { Model } from "../components/Model";
import { Stars } from "../components/Space";
import { Camera, Stage, type Vec3 } from "../components/Stage";
import { clamp, theme } from "../theme";
import { Figure, mix, Overlay, ramp, Spark } from "./voyager/shared";
import { interpolate } from "remotion";

const SUN = new THREE.Vector3(-0.75, 0.42, 0.52).normalize();

/** Rings drawn at their true proportions: C, B, the Cassini Division and A. */
const ringVertex = `
varying vec3 p;
void main() { p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const ringFragment = `
uniform vec3 sun;
varying vec3 p;
float h(float x) { return fract(sin(x * 91.7) * 4375.5); }
float n(float x) { float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
void main() {
  float r = length(p.xy);
  float band = 0.55 * n(r * 60.0) + 0.3 * n(r * 190.0) + 0.15 * n(r * 22.0);
  float c = smoothstep(1.235, 1.25, r) * (1.0 - smoothstep(1.52, 1.53, r)) * 0.28;
  float b = smoothstep(1.52, 1.54, r) * (1.0 - smoothstep(1.945, 1.955, r)) * 0.95;
  float a = smoothstep(2.02, 2.03, r) * (1.0 - smoothstep(2.265, 2.272, r)) * 0.7;
  a *= 1.0 - 0.8 * smoothstep(2.205, 2.21, r) * (1.0 - smoothstep(2.216, 2.221, r));
  float alpha = (c + b + a) * (0.62 + 0.5 * band);
  float along = dot(p, sun);
  float shade = along < 0.0 && length(p - sun * along) < 1.0 ? 0.06 : 1.0;
  gl_FragColor = vec4(mix(vec3(0.62, 0.52, 0.4), vec3(0.95, 0.86, 0.7), band) * shade, alpha);
}`;

/** Saturn with radius 1. `tilt` turns the whole system. */
export const Saturn: React.FC<{ tilt: Vec3; spin?: number }> = ({
  tilt,
  spin = 0,
}) => {
  const map = useLoader(THREE.TextureLoader, staticFile("images/saturn.jpg"));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const uniforms = useMemo(() => {
    const local = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(...tilt))
      .multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))
      .invert();
    return { sun: { value: SUN.clone().transformDirection(local) } };
  }, [tilt]);
  return (
    <group rotation={tilt}>
      <mesh scale={[1, 0.902, 1]} rotation={[0, spin, 0]}>
        <sphereGeometry args={[1, 128, 96]} />
        <meshStandardMaterial map={map} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.2, 2.3, 180, 1]} />
        <shaderMaterial
          vertexShader={ringVertex}
          fragmentShader={ringFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

const space = {
  environment: 0.06,
  keyLight: SUN.clone().multiplyScalar(20).toArray() as Vec3,
  keyIntensity: 3.6,
  rimIntensity: 0.5,
};

const HOOK_TILT: Vec3 = [0.34, 0, 0.3];
/** 0–3.35 s. The probe falls towards Saturn; the line it leaves runs through the clip. */
const Hook: Scene = ({ start }) => {
  const t = useClipTime(start);
  const points = useMemo(
    () => [
      new THREE.Vector3(-2.6, -4.6, 5.6),
      new THREE.Vector3(-1.5, -2.1, 4),
      new THREE.Vector3(-0.5, -0.55, 1.6),
      new THREE.Vector3(0.35, 0.3, -1.6),
      new THREE.Vector3(0.7, 0.5, -3.4),
    ],
    [],
  );
  const go = 0.5 + ramp(t, 0, 3.4, Easing.bezier(0.3, 0.2, 0.7, 0.75)) * 0.4;
  const p = new THREE.CatmullRomCurve3(points).getPointAt(go);
  const why = ramp(t, 1.65, 1.95, theme.ease.out);
  return (
    <AbsoluteFill>
      <Stage {...space} environment={0.3}>
        <Camera position={[0, 0, 12 - t * 0.25]} target={[0, 0, 0]} fov={32} />
        <Stars seed="cassini" count={600} drift={t * 0.4} />
        <group position={[0.75, -0.35, -6]} scale={2.55}>
          <Saturn tilt={HOOK_TILT} spin={t * 0.05} />
        </group>
        <Path3D points={points} to={go - 0.015} radius={0.016} />
        <group position={p} rotation={[0.7 + t * 0.06, 0.6 + t * 0.1, 0.5]}>
          <Model name="cassini" size={2.7} />
        </group>
      </Stage>
      <Figure
        label="คำสั่งสุดท้าย"
        size={mix(150, 250, why)}
        color={why > 0 ? theme.colors.hero : theme.colors.text}
      >
        {why > 0 ? "ทำไม?" : "2017"}
      </Figure>
    </AbsoluteFill>
  );
};

// Radius in AU and turn in degrees at each date; the fly-bys bend the path outwards
const ROUTE: [number, number, number][] = [
  [1997.79, 1, 0],
  [1998.32, 0.72, 190],
  [1998.92, 1.58, 330],
  [1999.48, 0.72, 560],
  [1999.63, 1, 630],
  [2000.3, 3.1, 735],
  [2001.0, 5.2, 775],
  [2002.5, 7.6, 806],
  [2004.5, 9.05, 828],
];
const AU = 44;
const CENTRE = { x: 540, y: 890 };
const polar = (r: number, degrees: number) => {
  const a = ((degrees + 272) * Math.PI) / 180;
  return {
    x: CENTRE.x + Math.cos(a) * r * AU,
    y: CENTRE.y - Math.sin(a) * r * AU,
  };
};
const routeCurve = new THREE.CatmullRomCurve3(
  ROUTE.map(([year, r, turn]) => new THREE.Vector3(year, r, turn)),
  false,
  "centripetal",
);
const ROUTE_STEPS = new Array(421).fill(0).map((_, i) => {
  const p = routeCurve.getPoint(i / 420);
  return { year: p.x, ...polar(p.y, p.z) };
});

/** 3.35–8.9 s. Seven years from Earth to Saturn, seen from above, orbits to scale. */
const Journey: Scene = ({ start }) => {
  const t = useClipTime(start);
  const year = mix(
    1997.79,
    2004.5,
    ramp(t, 3.9, 8.35, Easing.bezier(0.35, 0, 0.6, 1)),
  );
  const zoom = mix(4.2, 1, ramp(t, 4.4, 7, theme.ease.inOut));
  const dive = ramp(t, 8.3, 8.9, theme.ease.in);
  const done = ROUTE_STEPS.filter((s) => s.year <= year);
  const now = done[done.length - 1] ?? ROUTE_STEPS[0];
  const end = ROUTE_STEPS[420];
  const scale = zoom * (1 + dive * 9);
  const focus = {
    x: mix(mix(now.x, 540, ramp(t, 4.4, 6.4)), end.x, dive),
    y: mix(mix(now.y, 890, ramp(t, 4.4, 6.4)), end.y, dive),
  };
  const planet = (r: number, period: number, meet: number, turn: number) =>
    polar(r, turn + ((year - meet) * 360) / period);
  const planets = [
    { ...planet(1, 1, 1997.79, 0), r: 8, color: "#6FA3FF", orbit: 1 },
    { ...planet(5.2, 11.86, 2001.0, 775), r: 13, color: "#D9A878", orbit: 5.2 },
    { ...planet(9.2, 29.46, 2004.5, 828), r: 12, color: "#E8CF9A", orbit: 9.2 },
  ];
  return (
    <AbsoluteFill>
      <Stage {...space}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="route" count={500} drift={t * 0.3} />
      </Stage>
      <Overlay>
        <defs>
          <radialGradient id="sun">
            <stop offset="0" stopColor="#FFF7DF" />
            <stop offset="0.25" stopColor="#FFD27A" />
            <stop offset="1" stopColor="#FFB347" stopOpacity={0} />
          </radialGradient>
        </defs>
        <g
          transform={`translate(540 890) scale(${scale}) translate(${-focus.x} ${-focus.y})`}
          opacity={1 - ramp(t, 8.7, 8.9)}
        >
          <circle cx={540} cy={890} r={24} fill="url(#sun)" />
          {planets.map((p) => (
            <g key={p.orbit}>
              <circle
                cx={540}
                cy={890}
                r={p.orbit * AU}
                fill="none"
                stroke={theme.colors.dim}
                strokeOpacity={0.35}
                strokeWidth={3 / scale}
              />
              <circle cx={p.x} cy={p.y} r={p.r / zoom ** 0.45} fill={p.color} />
            </g>
          ))}
          <ellipse
            cx={planets[2].x}
            cy={planets[2].y}
            rx={27}
            ry={8}
            fill="none"
            stroke="#E8CF9A"
            strokeWidth={4}
            transform={`rotate(-18 ${planets[2].x} ${planets[2].y})`}
          />
          <polyline
            points={done.map((s) => `${s.x},${s.y}`).join(" ")}
            fill="none"
            stroke={theme.colors.hero}
            strokeWidth={7 / scale}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Spark x={now.x} y={now.y} r={34 / scale ** 0.8} />
        </g>
      </Overlay>
      <Figure size={250} opacity={ramp(t, 3.5, 3.7)}>
        {Math.floor(year)}
      </Figure>
    </AbsoluteFill>
  );
};

/** An inclined ellipse around Saturn with its nearest point at `near` radii. */
const orbit = (
  near: number,
  far: number,
  node: number,
  inclination: number,
  turn: number,
) => {
  const a = (near + far) / 2;
  const e = (far - near) / (far + near);
  const b = a * Math.sqrt(1 - e * e);
  const m = new THREE.Matrix4()
    .makeRotationY(node)
    .multiply(new THREE.Matrix4().makeRotationX(inclination))
    .multiply(new THREE.Matrix4().makeRotationY(turn));
  return new Array(64).fill(0).map((_, i) => {
    const k = (i / 64) * Math.PI * 2;
    return new THREE.Vector3(
      a * (Math.cos(k) - e),
      0,
      b * Math.sin(k),
    ).applyMatrix4(m);
  });
};

const TOUR_TILT: Vec3 = [0.5, 0, 0.16];
/** 8.9–11.5 s. Thirteen years of orbits pile up around the planet. */
const Tour: Scene = ({ start }) => {
  const t = useClipTime(start);
  const loops = useMemo(
    () =>
      new Array(13).fill(0).map((_, i) => {
        const r = (k: string) => random(`tour-${k}-${i}`);
        return orbit(
          2.45 + r("n") * 0.5,
          3.2 + r("f") * 1.6,
          r("o") * 6.3,
          (r("i") - 0.5) * 1.9,
          r("t") * 6.3,
        );
      }),
    [],
  );
  const run = ramp(t, 9.0, 11.3, Easing.bezier(0.3, 0, 0.6, 1)) * 13;
  const pull = ramp(t, 8.9, 11.5, theme.ease.drift);
  return (
    <AbsoluteFill>
      <Stage {...space}>
        <Camera
          position={[0, 0, 12 + pull * 1.2]}
          target={[0, 0, 0]}
          fov={32}
        />
        <Stars seed="tour" count={500} drift={t * 0.5} />
        <group position={at(540, 890)} scale={0.74}>
          <group rotation={[0, t * 0.12, 0]}>
            <Saturn tilt={TOUR_TILT} spin={t * 0.1} />
          </group>
          <group rotation={TOUR_TILT}>
            {loops.map((points, i) =>
              run > i ? (
                <Path3D
                  key={i}
                  points={points}
                  closed
                  to={run - i}
                  segments={160}
                  radius={0.011}
                  opacity={run - i < 1 ? 1 : 0.42}
                />
              ) : null,
            )}
          </group>
        </group>
      </Stage>
      <Figure size={250} color={theme.colors.hero}>
        {2004 + Math.min(13, Math.floor(run + 0.02))}
      </Figure>
    </AbsoluteFill>
  );
};

const MOON = { x: 540, y: 915, r: 320 };
/** Ice grains thrown out of the south pole, which faces up in this shot. */
const Plume: React.FC<{ t: number; power: number }> = ({ t, power }) => {
  const COUNT = 900;
  const grains = useMemo(
    () =>
      new Array(COUNT).fill(0).map((_, i) => {
        const r = (k: string) => random(`plume-${k}-${i}`);
        const jet = Math.floor(r("j") * 7) - 3;
        return {
          x: jet * 0.085 + (r("x") - 0.5) * 0.03,
          lean: jet * 0.1 + (r("l") - 0.5) * 0.16,
          life: r("p"),
          speed: 0.24 + r("v") * 0.26,
          size: 0.006 + r("s") ** 3 * 0.016,
        };
      }),
    [],
  );
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 8),
      new THREE.MeshBasicMaterial({
        color: "#CFE6FF",
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
      COUNT,
    );
    m.frustumCulled = false;
    return m;
  }, []);
  const matrix = new THREE.Matrix4();
  grains.forEach((g, i) => {
    const age = (g.life + t * g.speed) % 1;
    const h = age * 1.7;
    const s =
      g.size * (1 + age * 1.3) * (1 - age ** 2) * (i / COUNT < power ? 1 : 0);
    matrix.makeScale(s, s, s);
    matrix.setPosition(
      g.x + g.lean * h + Math.sin(g.life * 40 + age * 3) * 0.02 * age,
      Math.sqrt(Math.max(0, 1 - g.x ** 2)) * (MOON.r / UNIT) - 0.02 + h,
      0.1,
    );
    mesh.setMatrixAt(i, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const IceMoon: React.FC<{ rotation: Vec3; radius: number }> = ({
  rotation,
  radius,
}) => {
  const map = useLoader(
    THREE.TextureLoader,
    staticFile("images/enceladus.jpg"),
  );
  map.colorSpace = THREE.SRGBColorSpace;
  return (
    <mesh rotation={rotation}>
      <sphereGeometry args={[radius, 96, 96]} />
      <meshStandardMaterial
        map={map}
        bumpMap={map}
        bumpScale={2}
        roughness={0.9}
      />
    </mesh>
  );
};

/** 11.5–20 s. The jets of Enceladus, then a cut through the ice to the sea below. */
const Enceladus: Scene = ({ start }) => {
  const t = useClipTime(start);
  const cut = ramp(t, 15.75, 16.6, theme.ease.inOut);
  const life = ramp(t, 18.2, 19, theme.ease.out);
  const push = 1 + ramp(t, 11.5, 15.7, theme.ease.drift) * 0.05;
  const fly = ramp(t, 13.5, 15.6);
  const edge = MOON.x + MOON.r * (1 - cut * 1);
  const path = useMemo(
    () => [
      new THREE.Vector3(-3.2, 1.25, 1),
      new THREE.Vector3(-1.2, 1.75, 0.8),
      new THREE.Vector3(0.6, 1.95, 0.8),
      new THREE.Vector3(3.2, 1.7, 1),
    ],
    [],
  );
  const probe = new THREE.CatmullRomCurve3(path).getPointAt(fly);
  return (
    <AbsoluteFill>
      <Stage
        environment={0.1}
        keyLight={[-7, 5, 3]}
        keyColor="#FFFFFF"
        keyIntensity={3}
        rimIntensity={1.5}
      >
        <Camera position={[0, 0, 12 / push]} target={[0, 0, 0]} fov={32} />
        <Stars seed="ice" count={500} drift={t * 0.2} />
        <group position={at(MOON.x, MOON.y)}>
          <IceMoon
            rotation={[Math.PI - 0.5, 2.2 + t * 0.03, 0.1]}
            radius={MOON.r / UNIT}
          />
          <Plume t={t} power={ramp(t, 12.9, 14.2)} />
        </group>
        {fly > 0 && fly < 1 ? (
          <>
            <Path3D points={path} to={fly - 0.02} from={fly - 0.7} />
            <group position={probe} rotation={[0.5, 1.2, -0.3]}>
              <Model name="cassini" size={0.85} />
            </group>
          </>
        ) : null}
      </Stage>
      <div
        style={{
          position: "absolute",
          inset: 0,
          scale: String(push),
          transformOrigin: "540px 960px",
        }}
      >
        <Overlay>
          <defs>
            <clipPath id="half">
              <rect x={edge} y={500} width={MOON.r * 2} height={900} />
            </clipPath>
            <radialGradient
              id="sea"
              cx={MOON.x}
              cy={MOON.y}
              r={270}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0.66" stopColor="#0B2E5C" />
              <stop offset="1" stopColor="#2F8FE0" />
            </radialGradient>
            <radialGradient
              id="rock"
              cx={MOON.x - 40}
              cy={MOON.y - 60}
              r={220}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor="#8A6248" />
              <stop offset="1" stopColor="#3B2A20" />
            </radialGradient>
          </defs>
          <g clipPath="url(#half)">
            <circle cx={MOON.x} cy={MOON.y} r={MOON.r + 2} fill="#DCE8F2" />
            <circle cx={MOON.x} cy={MOON.y} r={MOON.r - 52} fill="url(#sea)" />
            {/* Warm vents on the sea floor and what might rise from them */}
            {new Array(46).fill(0).map((_, i) => {
              const r = (k: string) => random(`vent-${k}-${i}`);
              const a = -1.45 + r("a") * 2.9;
              const age = (r("p") + t * (0.16 + r("v") * 0.14)) % 1;
              const d = 186 + age * 88;
              return (
                <circle
                  key={i}
                  cx={MOON.x + Math.cos(a) * d}
                  cy={MOON.y + Math.sin(a) * d}
                  r={(2.5 + r("s") * 5) * (1 + life * 0.5)}
                  fill={life > 0 ? theme.colors.hero : "#BFE3FF"}
                  opacity={Math.sin(Math.PI * age) * (0.45 + life * 0.5)}
                />
              );
            })}
            <circle cx={MOON.x} cy={MOON.y} r={182} fill="url(#rock)" />
          </g>
          {cut > 0 && cut < 1 ? (
            <line
              x1={edge}
              x2={edge}
              y1={MOON.y - MOON.r - 40}
              y2={MOON.y + MOON.r + 40}
              stroke={theme.colors.hero}
              strokeWidth={5}
            />
          ) : null}
          {cut === 1 ? (
            <g
              stroke={theme.colors.text}
              strokeWidth={3}
              opacity={ramp(t, 16.6, 16.8)}
            >
              <line x1={MOON.x + 260} y1={MOON.y - 160} x2={900} y2={640} />
              <line
                x1={MOON.x + 230}
                y1={MOON.y + 20}
                x2={910}
                y2={960}
                opacity={ramp(t, 16.9, 17.1)}
              />
            </g>
          ) : null}
        </Overlay>
        <Tag x={905} y={605} opacity={ramp(t, 16.6, 16.8)}>
          เปลือกน้ำแข็ง
        </Tag>
        <Tag x={990} y={960} opacity={ramp(t, 16.9, 17.1)} color="#8CCBFF">
          ทะเล
        </Tag>
      </div>
      <Figure
        label="กว้างแค่ราว"
        unit="กม."
        size={220}
        opacity={ramp(t, 11.8, 12.1) * (1 - ramp(t, 12.9, 13.1))}
      >
        {Math.round(ramp(t, 11.8, 12.8, theme.ease.out) * 50) * 10}
      </Figure>
      <Tag
        x={540}
        y={1590}
        opacity={ramp(t, 16.2, 16.5)}
        color={theme.colors.dim}
        size={40}
      >
        ภาพตัดขวางจำลอง ไม่ตามสัดส่วน
      </Tag>
    </AbsoluteFill>
  );
};

/** 20–25.45 s. Fuel runs down and the drifting path ends on the moon. */
const Fuel: Scene = ({ start }) => {
  const t = useClipTime(start);
  const level = interpolate(t, [20.1, 21.3, 25], [0.34, 0.06, 0.02], clamp);
  const drift = ramp(t, 21.5, 23.7, Easing.bezier(0.4, 0, 0.7, 1));
  const stain = ramp(t, 23.75, 25.3, theme.ease.out);
  const from = { x: 330, y: 640 };
  const hit = { x: 690, y: 905 };
  const d = `M ${from.x} ${from.y} C 560 520, 800 640, ${hit.x} ${hit.y}`;
  return (
    <AbsoluteFill>
      <Stage {...space} environment={0.35} keyIntensity={4}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="fuel" count={520} drift={t * 0.3} />
        <group position={at(740, 1070)}>
          <IceMoon rotation={[0.3, 2.9 + t * 0.03, 0.2]} radius={0.62} />
        </group>
        <group
          position={at(from.x - 20, from.y + 50, 0.5)}
          rotation={[0.5 + t * 0.03, 0.9 + t * 0.08, 0.3]}
        >
          <Model name="cassini" size={2.3} />
        </group>
      </Stage>
      <Overlay>
        <defs>
          <mask id="drawn">
            <path
              d={d}
              pathLength={1}
              fill="none"
              stroke="#fff"
              strokeWidth={30}
              strokeDasharray={`${drift} 2`}
            />
          </mask>
          <clipPath id="moon">
            <circle cx={740} cy={1070} r={173} />
          </clipPath>
        </defs>
        <path
          d={d}
          fill="none"
          stroke={theme.colors.hero}
          strokeWidth={7}
          strokeDasharray="4 22"
          strokeLinecap="round"
          mask="url(#drawn)"
        />
        {stain > 0 ? (
          <>
            <g clipPath="url(#moon)">
              {new Array(26).fill(0).map((_, i) => {
                const r = (k: string) => random(`stain-${k}-${i}`);
                const a = 0.3 + r("a") * 2.9;
                const far = r("d") * 250 * stain;
                return (
                  <circle
                    key={i}
                    cx={hit.x + Math.cos(a) * far}
                    cy={hit.y + Math.sin(a) * far}
                    r={(14 + r("s") * 34) * Math.min(1, stain * 1.6)}
                    fill="#E5452F"
                    opacity={0.42}
                  />
                );
              })}
            </g>
            <circle
              cx={hit.x}
              cy={hit.y}
              r={20 + stain * 190}
              fill="none"
              stroke="#E5452F"
              strokeWidth={9 * (1 - stain)}
            />
          </>
        ) : null}
      </Overlay>
      <div
        style={{
          position: "absolute",
          left: 84,
          top: 236,
          fontSize: 50,
          fontWeight: 500,
          color: theme.colors.text,
        }}
      >
        เชื้อเพลิง
      </div>
      <div
        style={{
          position: "absolute",
          left: 84,
          top: 322,
          width: 620,
          height: 56,
          borderRadius: 28,
          border: `5px solid ${theme.colors.text}`,
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${level * 100}%`,
            height: "100%",
            backgroundColor: level < 0.1 ? "#E5452F" : theme.colors.hero,
            opacity: level < 0.1 && (t * 2) % 1 > 0.6 ? 0.35 : 1,
          }}
        />
      </div>
      <Tag
        x={996}
        y={560}
        align="right"
        size={44}
        opacity={ramp(t, 21.6, 21.9)}
      >
        ถ้าไม่ทำอะไรเลย
      </Tag>
    </AbsoluteFill>
  );
};

const FINALE_TILT: Vec3 = [0.62, 0, -0.2];
/** 25.45–30.5 s. Twenty-two dives through the gap inside the rings. */
const Finale: Scene = ({ start }) => {
  const t = useClipTime(start);
  const loops = useMemo(
    () =>
      new Array(22)
        .fill(0)
        .map((_, i) =>
          orbit(1.1, 4.1, -1.25 + i * 0.022, 1.12, Math.PI + 0.1 + i * 0.012),
        ),
    [],
  );
  const run = ramp(t, 26.6, 30.4, Easing.bezier(0.42, 0, 0.7, 1)) * 22;
  const index = Math.min(21, Math.floor(run));
  const spot = new THREE.CatmullRomCurve3(loops[index], true).getPoint(
    Math.min(0.999, run - index),
  );
  const push = ramp(t, 25.45, 30.5, theme.ease.drift);
  return (
    <AbsoluteFill>
      <Stage {...space}>
        <Camera
          position={[0, 0, 12.4 - push * 0.8]}
          target={[0, 0, 0]}
          fov={32}
        />
        <Stars seed="finale" count={520} drift={t * 0.4} />
        <group position={at(500, 900)} scale={0.98}>
          <Saturn tilt={FINALE_TILT} spin={t * 0.12} />
          <group rotation={FINALE_TILT}>
            {loops.map((points, i) =>
              run > i ? (
                <Path3D
                  key={i}
                  points={points}
                  closed
                  to={run - i}
                  segments={200}
                  radius={0.008}
                  opacity={run - i < 1 ? 1 : 0.5}
                />
              ) : null,
            )}
            {run > 0 ? (
              <mesh position={spot}>
                <sphereGeometry args={[0.045, 16, 16]} />
                <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
              </mesh>
            ) : null}
          </group>
        </group>
      </Stage>
      <Figure
        label="ลอดไปแล้ว"
        unit="รอบ"
        size={230}
        opacity={ramp(t, 26.5, 26.7)}
      >
        {Math.min(22, Math.floor(run + 0.02))}
      </Figure>
      <Tag
        x={996}
        y={500}
        align="right"
        size={42}
        opacity={ramp(t, 27.3, 27.6)}
      >
        ช่องนี้กว้างราว 2,000 กม.
      </Tag>
    </AbsoluteFill>
  );
};

const air = `
uniform float time;
uniform float heat;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main() {
  vec2 p = vUv;
  float deep = heat;
  vec3 c = mix(vec3(0.015, 0.022, 0.04), vec3(0.36, 0.24, 0.12), smoothstep(0.75 - deep * 0.9, -0.1, p.y));
  c = mix(c, vec3(0.8, 0.58, 0.32), smoothstep(0.35, 1.0, deep) * (1.0 - p.y * 0.65));
  float s = vn(vec2((p.x + p.y * 0.18) * 34.0, p.y * 2.2 - time * 7.0));
  s *= vn(vec2(p.x * 9.0, p.y * 1.1 - time * 4.0));
  c += vec3(1.0, 0.72, 0.4) * pow(s, 2.2) * deep * 0.9;
  gl_FragColor = vec4(c, 1.0);
}`;
const passThrough = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }`;

/** 30.5–34.1 s. Into the clouds; the probe glows, breaks up and becomes its own trail. */
const Plunge: Scene = ({ start }) => {
  const t = useClipTime(start);
  const heat = ramp(t, 30.5, 33.2, theme.ease.inOut);
  const gone = ramp(t, 33.1, 33.9, theme.ease.in);
  const uniforms = useMemo(
    () => ({ time: { value: 0 }, heat: { value: 0 } }),
    [],
  );
  uniforms.time.value = t - 30.5;
  uniforms.heat.value = heat;
  const shake = (k: number) => Math.sin(t * k) * heat * 7;
  const x = mix(700, 480, ramp(t, 30.5, 33.9)) + shake(61);
  const y = mix(560, 900, ramp(t, 30.5, 33.9)) + shake(47);
  return (
    <AbsoluteFill>
      <Stage
        environment={0.35}
        keyLight={[-5, 6, 5]}
        keyIntensity={3.4}
        rimLight={[-2, -7, 2]}
        rimColor="#FF8A3C"
        rimIntensity={heat * 9}
      >
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <mesh frustumCulled={false} renderOrder={-1}>
          <planeGeometry args={[2, 2]} />
          <shaderMaterial
            vertexShader={passThrough}
            fragmentShader={air}
            uniforms={uniforms}
            depthWrite={false}
          />
        </mesh>
        <group
          position={at(x, y)}
          rotation={[0.9 + gone * 1.6, 0.7 + t * 0.1, 0.5 - gone * 1.1]}
          scale={1 - gone * 0.75}
        >
          <Model name="cassini" size={mix(4, 2.9, heat)} />
        </group>
      </Stage>
      <Overlay>
        <defs>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.3" stopColor="#FFD08A" stopOpacity={0.75} />
            <stop offset="1" stopColor="#FF7A2E" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="tail" x1="0" x2="1" y1="1" y2="0">
            <stop offset="0" stopColor="#FFE2B0" />
            <stop offset="1" stopColor="#FFB347" stopOpacity={0} />
          </linearGradient>
        </defs>
        <g style={{ filter: "blur(16px)" }} opacity={heat ** 2 * 0.8}>
          {[-70, -28, 16, 58, 96].map((dx, i) => (
            <path
              key={dx}
              d={`M ${x + dx * 0.4 - 12} ${y + 10} l ${230 + dx} ${-700 - i * 90} l ${26 + i * 5} 0 L ${x + dx * 0.4 + 14} ${y + 10} Z`}
              fill="url(#tail)"
            />
          ))}
        </g>
        <circle
          cx={x - 10}
          cy={y + 40}
          r={80 + heat * 190 + gone * 120}
          fill="url(#glow)"
          opacity={heat ** 2 * (0.5 + gone * 0.5)}
        />
        {new Array(22).fill(0).map((_, i) => {
          const r = (k: string) => random(`bit-${k}-${i}`);
          const age = gone * (0.5 + r("v"));
          return gone > 0 ? (
            <circle
              key={i}
              cx={x + (r("x") - 0.25) * 420 * age}
              cy={y - r("y") * 620 * age}
              r={(3 + r("s") * 8) * (1 - age * 0.5)}
              fill="#FFF1D0"
            />
          ) : null;
        })}
      </Overlay>
      <AbsoluteFill
        style={{
          backgroundColor: theme.colors.space,
          opacity: ramp(t, 33.85, 34.1),
        }}
      />
    </AbsoluteFill>
  );
};

const EARTH = { x: 870, y: 560 };
const DISH = { x: 540, y: 975 };
/** 34.1–41.5 s. The dish stays on Earth; the last signal arrives after the probe is gone. */
const Goodbye: Scene = ({ start }) => {
  const t = useClipTime(start);
  const turn = ramp(t, 34.1, 35.5, theme.ease.inOut);
  const off = ramp(t, 38, 38.7);
  const travel = ramp(t, 35.9, 38.6);
  const card = ramp(t, 39, 39.3);
  // Pulses leave until 38 s, then the line empties towards Earth
  const pulses = new Array(40).fill(0).flatMap((_, i) => {
    const born = 35.7 + i * 0.2;
    const p = (t - born) / 1.3;
    return born <= 38 && p > 0 && p < 1 ? [p] : [];
  });
  const earth = 120 + ramp(t, 38.9, 41.5, theme.ease.drift) * 60;
  return (
    <AbsoluteFill>
      <Stage
        {...space}
        environment={0.4 * (1 - off)}
        keyIntensity={4.2 * (1 - off)}
        rimIntensity={0.5 * (1 - off)}
      >
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="goodbye" count={650} drift={t * 0.25} />
        {off < 1 ? (
          <group
            position={at(310, 900)}
            rotation={[
              mix(1.6, 1.15, turn),
              mix(-0.9, 0.35, turn),
              mix(0.5, -0.75, turn),
            ]}
          >
            <Model name="cassini" size={3.3} />
          </group>
        ) : null}
      </Stage>
      <Img
        src={staticFile("images/earth.jpg")}
        style={{
          position: "absolute",
          width: earth,
          left: EARTH.x - earth / 2,
          top: EARTH.y - earth * 0.53,
          mixBlendMode: "screen",
        }}
      />
      <Overlay>
        <line
          x1={DISH.x}
          y1={DISH.y}
          x2={EARTH.x}
          y2={EARTH.y}
          stroke={theme.colors.dim}
          strokeWidth={3}
          strokeDasharray="3 16"
          opacity={ramp(t, 35.3, 35.7) * 0.6 * (1 - card)}
        />
        {pulses.map((p) => (
          <Spark
            key={p}
            x={mix(DISH.x, EARTH.x, p)}
            y={mix(DISH.y, EARTH.y, p)}
            r={38}
          />
        ))}
        <circle
          cx={EARTH.x}
          cy={EARTH.y}
          r={70 + ramp(t, 39.2, 40.1, theme.ease.out) * 190}
          fill="none"
          stroke={theme.colors.hero}
          strokeWidth={8 * (1 - ramp(t, 39.2, 40.1))}
          opacity={t > 39.2 ? 1 : 0}
        />
      </Overlay>
      <Figure
        label={
          card > 0
            ? "สัญญาณสุดท้ายมาถึงโลก หลังยานหายไป"
            : "สัญญาณใช้เวลาเดินทางถึงโลก"
        }
        unit="นาที"
        size={230}
        opacity={ramp(t, 35.9, 36.1)}
      >
        {Math.round(travel * 83)}
      </Figure>
      <EndCard
        t={t}
        from={39.15}
        top={980}
        question="ถ้าเป็นคุณ จะสั่งไหม?"
        credit="โมเดล 3D และภาพดาว: NASA"
      />
    </AbsoluteFill>
  );
};

// Seconds. Cuts sit just before the phrase they belong to in captions/cassini.json.
export const cassiniCuts = [
  { name: "Hook", from: 0, to: 3.35, Scene: Hook },
  { name: "Journey", from: 3.35, to: 8.9, Scene: Journey },
  { name: "Tour", from: 8.9, to: 11.5, Scene: Tour },
  { name: "Enceladus", from: 11.5, to: 20, Scene: Enceladus },
  { name: "Fuel", from: 20, to: 25.45, Scene: Fuel },
  { name: "Finale", from: 25.45, to: 30.5, Scene: Finale },
  { name: "Plunge", from: 30.5, to: 34.1, Scene: Plunge },
  { name: "Goodbye", from: 34.1, to: 41.5, Scene: Goodbye },
];
