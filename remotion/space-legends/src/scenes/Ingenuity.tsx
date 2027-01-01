import React, { useCallback, useMemo } from "react";
import { AbsoluteFill, Easing, random } from "remotion";
import * as THREE from "three";
import {
  EndCard,
  Path3D,
  Tag,
  useClipTime,
  type Scene,
} from "../components/Film";
import { Model } from "../components/Model";
import { Camera, Stage, type Vec3 } from "../components/Stage";
import { theme } from "../theme";
import { groundHeight, Terrain } from "./Mars";
import { Figure, mix, Overlay, ramp } from "./voyager/shared";

const SKY =
  "linear-gradient(#1A0E0B 0%, #5A3322 30%, #C68A5C 56%, #C68A5C 100%)";

const discVertex = `
varying vec2 p;
void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const discFragment = `
uniform float amount;
uniform float turn;
varying vec2 p;
void main() {
  float r = length(p);
  float a = atan(p.y, p.x) - turn;
  float blade = pow(abs(cos(a)), 5.0);
  float edge = smoothstep(0.25, 0.5, r) * (1.0 - smoothstep(3.0, 3.1, r));
  gl_FragColor = vec4(vec3(0.09, 0.075, 0.065), edge * amount * (0.2 + 0.42 * blade));
}`;

/** The helicopter with turning rotors. `blur` swaps crisp blades for a smeared disc. */
const Helicopter: React.FC<{
  size: number;
  turn: number;
  blur: number;
  broken?: boolean;
}> = ({ size, turn, blur, broken = false }) => {
  const prepare = useCallback(
    (object: THREE.Object3D) => {
      for (const name of ["rotors_01", "rotors_02"]) {
        const rotor = object.getObjectByName(name);
        if (!rotor) throw new Error(`Ingenuity model has no ${name}`);
        rotor.userData.rest = rotor.quaternion.clone();
        rotor.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.material = (mesh.material as THREE.Material).clone();
          mesh.material.transparent = true;
          if (broken && name === "rotors_01") {
            // Flight 72 damaged the blade tips: drop what lies beyond a ragged line
            const g = mesh.geometry.toNonIndexed();
            const pos = g.attributes.position;
            const keep: number[] = [];
            for (let i = 0; i < pos.count; i += 3) {
              const cut = 0.27 + 0.03 * random(`cut${i}`);
              if (Math.max(pos.getZ(i), pos.getZ(i + 1), pos.getZ(i + 2)) < cut)
                keep.push(i, i + 1, i + 2);
            }
            g.setIndex(keep);
            mesh.geometry = g;
          }
        });
        const disc = new THREE.Mesh(
          new THREE.CircleGeometry(3.1, 72),
          new THREE.ShaderMaterial({
            vertexShader: discVertex,
            fragmentShader: discFragment,
            uniforms: { amount: { value: 0 }, turn: { value: 0 } },
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        );
        disc.name = `${name}-disc`;
        disc.position.copy(rotor.position);
        disc.rotation.y = Math.PI / 2;
        rotor.parent?.add(disc);
      }
    },
    [broken],
  );
  const pose = (object: THREE.Object3D) => {
    ["rotors_01", "rotors_02"].forEach((name, i) => {
      const angle = (i ? -1 : 1) * turn;
      const rotor = object.getObjectByName(name)!;
      rotor.quaternion
        .setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle)
        .multiply(rotor.userData.rest);
      rotor.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh)
          (mesh.material as THREE.Material).opacity = 1 - blur * 0.72;
      });
      const disc = object.getObjectByName(`${name}-disc`) as THREE.Mesh;
      const { uniforms } = disc.material as THREE.ShaderMaterial;
      uniforms.amount.value = blur;
      uniforms.turn.value = angle;
    });
  };
  return (
    <Model
      name="ingenuity"
      size={size}
      origin="base"
      castShadow
      prepare={prepare}
      pose={pose}
    />
  );
};

const Mars: React.FC<{
  children: React.ReactNode;
  camera: Vec3;
  target: Vec3;
  fov?: number;
  sky?: string;
  light?: Vec3;
  fog?: [string, number, number];
  dim?: number;
  shade?: boolean;
}> = ({
  children,
  camera,
  target,
  fov = 36,
  sky = SKY,
  light = [6, 6.5, 4],
  fog = ["#C68A5C", 9, 30],
  dim = 1,
  shade = true,
}) => (
  <AbsoluteFill style={{ background: sky }}>
    <Stage
      shadows
      environment={0.4 * dim}
      keyLight={light}
      keyColor="#FFE2BD"
      keyIntensity={4 * dim}
      rimLight={[-6, 3, -5]}
      rimColor="#FFB98A"
      rimIntensity={2 * dim}
    >
      <fog attach="fog" args={fog} />
      <Camera position={camera} target={target} fov={fov} />
      <Terrain />
      {children}
    </Stage>
    {/* Keeps the figure at the top readable over bright sand */}
    {shade ? (
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(rgba(20,10,7,0.72) 260px, transparent 640px)",
        }}
      />
    ) : null}
  </AbsoluteFill>
);

/** Dust pushed outwards along the ground by the rotors. */
const Dust: React.FC<{ t: number; power: number; spread?: number }> = ({
  t,
  power,
  spread = 3,
}) => {
  const COUNT = 260;
  const mesh = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const c = canvas.getContext("2d")!;
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    const m = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(canvas),
        color: "#D79A6C",
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
      COUNT,
    );
    m.frustumCulled = false;
    return m;
  }, []);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < COUNT; i++) {
    const r = (k: string) => random(`dust-${k}-${i}`);
    const age = (r("p") + t * (0.5 + r("v") * 0.5)) % 1;
    const a = r("a") * 6.283 + age * 0.5;
    const d = (0.25 + age * (0.5 + r("d") * 0.5)) * spread;
    const s =
      (0.25 + age * 0.9) * Math.sin(Math.PI * age) * power * (spread / 3);
    matrix.makeScale(s, s * 0.7, s);
    matrix.setPosition(
      Math.cos(a) * d,
      0.08 + age * 0.35 * r("h"),
      Math.sin(a) * d,
    );
    mesh.setMatrixAt(i, matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const HOP = { width: 76, height: 50, perRow: 12 };
/** One small arc per flight, twelve in a row. */
const Hops: React.FC<{ flights: number; opacity?: number }> = ({
  flights,
  opacity = 1,
}) => (
  <Overlay>
    <g opacity={opacity}>
      {new Array(Math.ceil(flights)).fill(0).map((_, i) => {
        const x = 84 + (i % HOP.perRow) * HOP.width;
        const y = 590 + Math.floor(i / HOP.perRow) * HOP.height;
        return (
          <path
            key={i}
            d={`M ${x} ${y} q ${HOP.width / 2} -64 ${HOP.width} 0`}
            pathLength={1}
            strokeDasharray={`${Math.min(1, flights - i)} 2`}
            fill="none"
            stroke={i < 5 ? theme.colors.text : theme.colors.hero}
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  </Overlay>
);

/** 0–5.45 s. Five flights were the plan; the arcs keep coming until there are 72. */
const Hook: Scene = ({ start }) => {
  const t = useClipTime(start);
  const flights =
    1 +
    ramp(t, 0, 1.25) * 4 +
    ramp(t, 1.75, 2.6, Easing.bezier(0.5, 0, 0.8, 1)) * 67;
  const near = ramp(t, 2.7, 5.4, theme.ease.inOut);
  const clear = 1 - ramp(t, 3.3, 3.7);
  const a = 0.28 + near * 0.95;
  const far = mix(8.6, 6.4, near);
  const lift = 0.55 + Math.sin(t * 1.7) * 0.06 + near * 0.35;
  return (
    <AbsoluteFill>
      <Mars
        camera={[Math.sin(a) * far, 1.5 + near * 0.3, Math.cos(a) * far]}
        target={[0, mix(1.5, 1.35, near), 0]}
      >
        <group
          position={[0, lift, 0]}
          rotation={[0.05 * Math.sin(t * 1.3), 0.4, -0.06]}
        >
          <Helicopter size={3.3} turn={t * 21} blur={0.8} />
        </group>
        <Dust t={t} power={1 - near * 0.6} />
      </Mars>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(rgba(20,10,7,0.6) 560px, transparent 860px)",
          opacity: clear,
        }}
      />
      <Hops flights={flights} opacity={clear} />
      <Figure
        label={t < 1.75 ? "แผนที่วางไว้" : "บินจริง"}
        unit="เที่ยว"
        size={230}
        color={t < 1.75 ? theme.colors.text : theme.colors.hero}
        opacity={clear}
      >
        {t < 1.75 ? 5 : Math.floor(flights)}
      </Figure>
    </AbsoluteFill>
  );
};

/** 5.45–11.1 s. Alone it looks large; then the camera backs off and finds the rover. */
const Together: Scene = ({ start }) => {
  const t = useClipTime(start);
  const back = ramp(t, 7.75, 10.2, theme.ease.inOut);
  const turn = ramp(t, 5.45, 11.1);
  const from = new THREE.Vector3(-0.75, 0.5, 2.75);
  const to = new THREE.Vector3(2.5 - turn * 0.5, 1.7, 8.4);
  const camera = from.lerp(to, back);
  const light = ramp(t, 5.9, 7.1, theme.ease.inOut);
  return (
    <AbsoluteFill>
      <Mars
        camera={[camera.x + turn * 0.3 * (1 - back), camera.y, camera.z]}
        target={[
          mix(0.9, -0.05, back),
          mix(0.17, 0.72, back),
          mix(1.5, 0, back),
        ]}
      >
        <group position={[0.9, 0.02, 1.5]} rotation={[0, 0.5, 0]}>
          <Helicopter size={1.1} turn={0.9} blur={0} />
        </group>
        <group position={[-0.55, 0, -0.9]} rotation={[0, 0.5, 0]}>
          <Model
            name="perseverance"
            size={2.75}
            origin="base"
            time={2}
            castShadow
          />
        </group>
      </Mars>
      <Figure
        label="ชั่งบนดาวอังคาร ลดลงเหลือ"
        unit="กก."
        size={220}
        opacity={ramp(t, 5.6, 5.8) * (1 - ramp(t, 7.8, 8))}
      >
        {mix(1.8, 0.68, light).toFixed(2)}
      </Figure>
      <Tag x={84} y={290} align="left" size={50} opacity={ramp(t, 9.6, 9.9)}>
        ขนาดเทียบกันจริง
      </Tag>
    </AbsoluteFill>
  );
};

/** 11.1–14.1 s. A hundred dots of air on Earth; less than one of them on Mars. */
const Air: Scene = ({ start }) => {
  const t = useClipTime(start);
  const mars = ramp(t, 12.2, 13, theme.ease.inOut);
  const grow = ramp(t, 11.1, 11.5, theme.ease.out);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#0B2747, #4E93CF)" }}>
      <AbsoluteFill style={{ background: SKY, opacity: mars }} />
      <Overlay>
        {new Array(100).fill(0).map((_, i) => {
          const last = i === 44;
          const leave = ramp(
            t,
            12.1 + random(`air${i}`) * 0.5,
            12.8 + random(`air${i}`) * 0.5,
            theme.ease.in,
          );
          const wave = Math.sin(t * 3 + i * 1.7) * 7;
          return (
            <circle
              key={i}
              cx={216 + (i % 10) * 72 + Math.cos(t * 2.4 + i * 2.3) * 7}
              cy={
                560 +
                Math.floor(i / 10) * 72 +
                wave -
                (last ? 0 : leave * (260 + random(`up${i}`) * 300))
              }
              r={
                (last ? 21 + ramp(t, 12.7, 13.2) * 3 : 21) *
                grow *
                (last ? 1 : 1 - leave)
              }
              fill={last && mars > 0.5 ? theme.colors.hero : "#F6F2EA"}
              opacity={last ? 1 : 0.9 * (1 - leave)}
            />
          );
        })}
      </Overlay>
      <div
        style={{
          position: "absolute",
          left: 84,
          top: 250,
          fontSize: 92,
          fontWeight: 800,
          color: mars > 0.5 ? theme.colors.hero : theme.colors.text,
        }}
      >
        {mars > 0.5 ? "อากาศดาวอังคาร" : "อากาศบนโลก"}
      </div>
    </AbsoluteFill>
  );
};

/** 14.1–18.5 s. The rotors spin up to flight speed, then the legs leave the ground. */
const Rotor: Scene = ({ start }) => {
  const t = useClipTime(start);
  const spin = ramp(t, 14.3, 16.9, Easing.bezier(0.5, 0, 0.5, 1));
  const lift = ramp(t, 17.3, 18.5, theme.ease.in);
  // The picture speeds up until the eye loses the blades
  const turn = 0.6 + 7 * Math.max(0, t - 14.3) ** 2;
  const a = 0.5 + (t - 14.1) * 0.09;
  return (
    <AbsoluteFill>
      <Mars
        camera={[
          Math.sin(a) * 5.4,
          3.5 - spin * 0.9,
          Math.cos(a) * 5.4 + spin * 1.5,
        ]}
        target={[0, 1.0 + lift * 0.25, 0]}
        fov={38}
      >
        <group position={[0, 0.02 + lift * 0.7, 0]} rotation={[0, 0.3, 0]}>
          <Helicopter size={3.5} turn={turn} blur={ramp(spin, 0.15, 0.75)} />
        </group>
        <Dust t={t} power={ramp(t, 15.9, 17.4) * 1.25} spread={3.6} />
      </Mars>
      <Figure unit="รอบ/นาที" size={210}>
        {Math.round(spin * 2537).toLocaleString("en-US")}
      </Figure>
    </AbsoluteFill>
  );
};

/** Front view of the 1903 Wright Flyer as a line drawing. */
const Flyer: React.FC<{ draw: number }> = ({ draw }) => {
  const line = (d: string, k: number, width = 5) => (
    <path
      key={d}
      d={d}
      pathLength={1}
      strokeDasharray={`${Math.min(1, Math.max(0, draw * 2.2 - k))} 2`}
      strokeWidth={width}
      fill="none"
      stroke={theme.colors.text}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
  return (
    <g>
      {line("M 90 720 Q 540 690 990 720", 0, 12)}
      {line("M 90 890 Q 540 860 990 890", 0.15, 12)}
      {[130, 260, 390, 690, 820, 950].map((x, i) =>
        line(`M ${x} 714 L ${x} 884`, 0.3 + i * 0.1),
      )}
      {[130, 260, 690, 820].map((x, i) =>
        line(
          `M ${x} 714 L ${x + 130} 884 M ${x + 130} 714 L ${x} 884`,
          0.6 + i * 0.1,
          2,
        ),
      )}
      {line("M 470 705 L 470 872 M 610 705 L 610 872", 0.5)}
      {line("M 325 690 Q 345 795 325 900 M 755 690 Q 735 795 755 900", 0.8, 9)}
      {line(
        "M 440 935 L 640 935 M 480 872 L 465 935 M 600 872 L 615 935",
        0.9,
        6,
      )}
      {line(
        "M 420 640 L 660 640 M 420 672 L 660 672 M 440 640 L 440 672 M 640 640 L 640 672",
        1,
        5,
      )}
    </g>
  );
};

/** 18.5–22 s. A scrap of the first aeroplane's wing crosses 118 years. */
const Cloth: Scene = ({ start }) => {
  const t = useClipTime(start);
  const cross = ramp(t, 19.85, 21.1, theme.ease.inOut);
  const year = Math.round(mix(1903, 2021, cross));
  const under = { x: 545, y: 792 };
  const x = mix(880, under.x, cross);
  const y = mix(722, under.y, cross) - Math.sin(Math.PI * cross) * 150;
  return (
    <AbsoluteFill style={{ backgroundColor: "#1B130D" }}>
      <AbsoluteFill style={{ opacity: cross }}>
        <Mars camera={[0, 2.5, 8.2]} target={[0, 1.1, 0]}>
          <group position={[0, 0.02, 0]} rotation={[0, 0.35, 0]}>
            <Helicopter size={3.9} turn={0.75} blur={0} />
          </group>
        </Mars>
      </AbsoluteFill>
      <div style={{ opacity: 1 - ramp(cross, 0.1, 0.7) }}>
        <Overlay>
          <Flyer draw={ramp(t, 18.5, 19.6, theme.ease.drift)} />
        </Overlay>
      </div>
      <Overlay>
        <rect
          x={-34}
          y={-26}
          width={68}
          height={52}
          fill="#E9D9B6"
          stroke={theme.colors.hero}
          strokeWidth={6}
          opacity={ramp(t, 19.3, 19.5)}
          transform={`translate(${x} ${y}) rotate(${Math.sin(t * 5) * 12 * Math.sin(Math.PI * cross)}) scale(${mix(1.25, 0.62, cross)})`}
        />
      </Overlay>
      <Figure size={250}>{year}</Figure>
      <Tag
        x={540}
        y={1010}
        size={44}
        opacity={ramp(t, 18.9, 19.2) * (1 - ramp(t, 19.8, 20))}
      >
        เครื่องบินของพี่น้องไรต์ (ภาพวาด)
      </Tag>
    </AbsoluteFill>
  );
};

/** 22–26.4 s. 19 April 2021: three metres up. Helicopter and height share one scale. */
const First: Scene = ({ start }) => {
  const t = useClipTime(start);
  const spin = ramp(t, 22.1, 24.4, theme.ease.in);
  const up = ramp(t, 24.55, 26, theme.ease.inOut);
  // The model is 1.1 units across for a 1.2 m rotor
  const metre = 1.1 / 1.2;
  const height = up * 3 * metre;
  return (
    <AbsoluteFill>
      <Mars
        camera={[2 - up * 0.4, 0.85 + up * 0.5, 5.2 + up * 4]}
        target={[-0.35 * up, mix(0.3, 1.75, up), 0]}
      >
        <Path3D
          points={[
            new THREE.Vector3(0, 0.03, 0),
            new THREE.Vector3(0, 1.4, 0),
            new THREE.Vector3(0, 2.78, 0),
          ]}
          to={up}
          radius={0.014}
        />
        <group
          position={[0, 0.02 + height, 0]}
          rotation={[0, 0.5 + up * 0.5, Math.sin(t * 5) * 0.02 * up]}
        >
          <Helicopter
            size={1.1}
            turn={6 * Math.max(0, t - 22.1) ** 2}
            blur={ramp(spin, 0.05, 0.6)}
          />
        </group>
        <Dust t={t} power={spin * (1 - up * 0.5) * 1.3} spread={1.5} />
      </Mars>
      <Figure
        label="สูงจากพื้น"
        unit="เมตร"
        size={230}
        opacity={ramp(t, 24.3, 24.5)}
      >
        {(up * 3).toFixed(1)}
      </Figure>
    </AbsoluteFill>
  );
};

/** 26.4–29.35 s. One row of days was the plan; thirty-two more rows follow. */
const Days: Scene = ({ start }) => {
  const t = useClipTime(start);
  const first = ramp(t, 26.45, 27.6);
  const more = ramp(t, 27.85, 29, Easing.bezier(0.4, 0, 0.7, 1));
  const count = Math.round(first * 30 + more * 960);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#1A0E0B, #3A2017)" }}>
      <svg
        width={1080}
        height={1920}
        style={{ position: "absolute", inset: 0 }}
      >
        {new Array(count).fill(0).map((_, i) => (
          <circle
            key={i}
            cx={105 + (i % 30) * 30}
            cy={540 + Math.floor(i / 30) * 21.5}
            r={i < 30 ? 10 : 7}
            fill={i < 30 ? theme.colors.text : theme.colors.hero}
          />
        ))}
      </svg>
      <Figure
        label={more > 0 ? "อยู่จริง (วันบนดาวอังคาร)" : "แผนที่วางไว้"}
        unit={more > 0 ? undefined : "วัน"}
        size={more === 1 ? 170 : 200}
        color={more > 0 ? theme.colors.hero : theme.colors.text}
      >
        {more === 1 ? "เกือบ 1,000" : count}
      </Figure>
    </AbsoluteFill>
  );
};

const ROUTE = new Array(26).fill(0).map((_, i) => {
  const k = i / 25;
  return [
    Math.sin(k * 9) * 3.4 * (1 - k * 0.3) + (random(`rx${i}`) - 0.5) * 1.8,
    10 - k * 21,
  ] as const;
});
/** Flight path that touches the ground between hops. */
const hopPath = (legs: readonly (readonly [number, number])[], top: number) =>
  legs.slice(1).flatMap(([x1, z1], i) => {
    const [x0, z0] = legs[i];
    return new Array(8).fill(0).map((_, k) => {
      const p = k / 8;
      const x = mix(x0, x1, p);
      const z = mix(z0, z1, p);
      return new THREE.Vector3(
        x,
        groundHeight(x, z) + 0.06 + Math.sin(Math.PI * p) * top,
        z,
      );
    });
  });

/** 29.35–30.9 s. Seventeen kilometres, hop by hop. */
const Route: Scene = ({ start }) => {
  const t = useClipTime(start);
  const points = useMemo(() => hopPath(ROUTE, 0.75), []);
  const go = ramp(t, 29.35, 30.75, Easing.bezier(0.3, 0, 0.5, 1));
  return (
    <AbsoluteFill>
      <Mars
        camera={[3 - go * 2, 19, 13.5]}
        target={[0, 0, 0.9]}
        fov={42}
        fog={["#C68A5C", 30, 60]}
      >
        <Path3D points={points} to={go} radius={0.055} segments={900} />
      </Mars>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(rgba(20,10,7,0.85) 380px, transparent 720px)",
        }}
      />
      <Figure unit="กม." size={250}>
        {(go * 17).toFixed(1)}
      </Figure>
    </AbsoluteFill>
  );
};

/** 30.9–33.95 s. The last landing: the rotors stop and one blade is short. */
const Landing: Scene = ({ start }) => {
  const t = useClipTime(start);
  const down = ramp(t, 30.9, 31.7, theme.ease.in);
  const hit = Math.exp(-Math.max(0, t - 31.7) * 7) * (t > 31.7 ? 1 : 0);
  const stop = ramp(t, 31.7, 32.9, theme.ease.out);
  const broken = t > 31.7;
  const close = ramp(t, 32.2, 33.95, theme.ease.inOut);
  return (
    <AbsoluteFill>
      <Mars
        shade={false}
        camera={[
          1.1 + close * 0.7 + hit * Math.sin(t * 90) * 0.08,
          2.3 + close * 0.15,
          7.9 - close * 1.5,
        ]}
        target={[0, 1.0 + close * 0.35, 0]}
      >
        <group
          position={[0, 0.02 + (1 - down) * 1.2, 0]}
          rotation={[0.02, 0.5, -0.13 * down + hit * 0.05]}
        >
          <Helicopter
            key={String(broken)}
            size={3.4}
            broken={broken}
            turn={t < 31.7 ? t * 21 : 31.7 * 21 + stop * 5}
            blur={t < 31.7 ? 0.8 : 0.8 * (1 - ramp(t, 31.7, 32.2))}
          />
        </group>
        <Dust t={t} power={1.2 - stop * 1.2 + hit} />
      </Mars>
      <AbsoluteFill
        style={{ backgroundColor: "#FFE9C8", opacity: hit * 0.35 }}
      />
    </AbsoluteFill>
  );
};

/** 33.95–41.5 s. Small on a wide plain, with every hop it made glowing behind it. */
const Legacy: Scene = ({ start }) => {
  const t = useClipTime(start);
  const away = ramp(t, 33.95, 39.6, theme.ease.inOut);
  const glow = ramp(t, 35.2, 38.6, theme.ease.inOut);
  const points = useMemo(() => {
    const legs = new Array(73).fill(0).map((_, i) => {
      const k = i / 72;
      return [
        k * k * 7 - Math.sin(k * 11) * 1.5 * k ** 0.5,
        -0.1 - k * 24,
      ] as const;
    });
    return hopPath(legs, 0.3);
  }, []);
  return (
    <AbsoluteFill>
      <Mars
        camera={[
          mix(1.7, -1.4, away),
          mix(0.9, 3.4, away),
          mix(3.1, 8.2, away),
        ]}
        target={[mix(0, 0.5, away), mix(0.15, -0.55, away), mix(0, -2, away)]}
        sky="linear-gradient(#0B0908 0%, #2B1811 26%, #7A4A30 50%, #8A5636 100%)"
        fog={["#7A4A30", 9, 34]}
        light={[-7, 2.6, -3]}
        dim={0.8}
        shade={false}
      >
        <Path3D points={points} to={glow} radius={0.018} segments={1400} />
        <group position={[0, 0.02, 0]} rotation={[0, 0.5, -0.1]}>
          <Helicopter size={1.1} broken turn={0.9} blur={0} />
        </group>
      </Mars>
      {/* The credit must stay readable over bright sand */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(transparent 1080px, rgba(20,8,5,0.86) 1300px)",
          opacity: ramp(t, 38.9, 39.5),
        }}
      />
      <EndCard
        t={t}
        from={39.05}
        top={1130}
        question="คุณทำอะไรได้เกินแผน?"
        credit="โมเดล 3D: NASA"
      />
    </AbsoluteFill>
  );
};

// Seconds. Cuts sit just before the phrase they belong to in captions/ingenuity.json.
export const ingenuityCuts = [
  { name: "Hook", from: 0, to: 5.45, Scene: Hook },
  { name: "Together", from: 5.45, to: 11.1, Scene: Together },
  { name: "Air", from: 11.1, to: 14.1, Scene: Air },
  { name: "Rotor", from: 14.1, to: 18.5, Scene: Rotor },
  { name: "Cloth", from: 18.5, to: 22, Scene: Cloth },
  { name: "First", from: 22, to: 26.4, Scene: First },
  { name: "Days", from: 26.4, to: 29.35, Scene: Days },
  { name: "Route", from: 29.35, to: 30.9, Scene: Route },
  { name: "Landing", from: 30.9, to: 33.95, Scene: Landing },
  { name: "Legacy", from: 33.95, to: 41.5, Scene: Legacy },
];
