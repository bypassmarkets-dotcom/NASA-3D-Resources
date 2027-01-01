import React, { useCallback, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import { AbsoluteFill, Easing, random, staticFile } from "remotion";
import * as THREE from "three";
import { Dots, type Dot } from "../components/Dots";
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
import { Person } from "../components/Person";
import { Stars } from "../components/Space";
import { Camera, Stage, type Vec3 } from "../components/Stage";
import { theme } from "../theme";
import { Figure, mix, Overlay, ramp, Spark } from "./voyager/shared";

const RISK = "#FF4B3E";
const GOLD = theme.colors.hero;
const POINTS = 300;
const risk = new THREE.Color(RISK);
const gold = new THREE.Color(GOLD);

/** The telescope, carrying 300 risky points. `passed` of them have turned gold. */
const Telescope: React.FC<{
  size: number;
  position: Vec3;
  rotation: Vec3;
  t: number;
  passed: number;
  points?: number;
}> = ({ size, position, rotation, t, passed, points = 1 }) => {
  const prepare = useCallback((object: THREE.Object3D) => {
    const all = new THREE.Box3().setFromObject(object);
    const span = all.max.x - all.min.x;
    const meshes: THREE.Mesh[] = [];
    object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const box = new THREE.Box3().setFromObject(mesh);
      // One flap floats free of the spacecraft in the file
      if ((box.min.x + box.max.x) / 2 < all.min.x + span * 0.16) {
        mesh.visible = false;
        return;
      }
      meshes.push(mesh);
      const old = mesh.material as THREE.MeshStandardMaterial;
      if (old.name.endsWith(":mirror_blinn")) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: "#F2B33D",
          metalness: 0.9,
          roughness: 0.22,
          emissive: "#5A3200",
        });
      }
    });
    const dots = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshBasicMaterial({
        toneMapped: false,
        transparent: true,
        opacity: 0.95,
        depthTest: false,
      }),
      POINTS,
    );
    dots.name = "risk";
    dots.renderOrder = 5;
    dots.frustumCulled = false;
    const places: THREE.Vector3[] = [];
    for (let i = 0; i < POINTS; i++) {
      const mesh = meshes[Math.floor(random(`mesh${i}`) * meshes.length)];
      const pos = mesh.geometry.attributes.position;
      places.push(
        new THREE.Vector3()
          .fromBufferAttribute(pos, Math.floor(random(`v${i}`) * pos.count))
          .applyMatrix4(mesh.matrixWorld),
      );
    }
    dots.userData = { places, span };
    object.add(dots);
  }, []);
  const pose = (object: THREE.Object3D) => {
    const dots = object.getObjectByName("risk") as THREE.InstancedMesh;
    const { places, span } = dots.userData as {
      places: THREE.Vector3[];
      span: number;
    };
    const m = new THREE.Matrix4();
    places.forEach((p, i) => {
      const done = i < passed;
      const blink = done
        ? 1 + Math.max(0, 1 - (passed - i) / 24) * 1.1
        : 0.75 + 0.45 * Math.sin(t * 7 + i * 2.4);
      const r = span * 0.0034 * blink * points;
      m.makeScale(r, r, r).setPosition(p);
      dots.setMatrixAt(i, m);
      dots.setColorAt(i, done ? gold : risk);
    });
    dots.instanceMatrix.needsUpdate = true;
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  };
  return (
    <group position={position} rotation={rotation}>
      <Model name="webb" size={size} prepare={prepare} pose={pose} />
    </group>
  );
};

const Planet: React.FC<{
  texture: "earth" | "moon-terrain";
  radius: number;
  position: Vec3;
  rotation: Vec3;
}> = ({ texture, radius, position, rotation }) => {
  const map = useLoader(
    THREE.TextureLoader,
    staticFile(`images/${texture}.jpg`),
  );
  map.colorSpace = THREE.SRGBColorSpace;
  return (
    <mesh position={position} rotation={rotation}>
      <sphereGeometry args={[radius, 48, 32]} />
      <meshStandardMaterial map={map} roughness={0.9} />
    </mesh>
  );
};

/** 0–3.4 s. The whole telescope, with every point that must not fail. */
const Hook: Scene = ({ start }) => {
  const t = useClipTime(start);
  const p = ramp(t, 0, 3.4, theme.ease.drift);
  return (
    <AbsoluteFill>
      <Stage environment={0.35} keyIntensity={3.4}>
        <Camera
          position={[0, 0.2, mix(12.4, 10.9, p)]}
          target={[0, 0.25, 0]}
          fov={32}
        />
        <Stars seed="webb" count={600} drift={t * 0.4} />
        <Telescope
          size={4.3}
          position={[-0.15, 0.62, 0]}
          rotation={[0.42, mix(-0.75, -1.2, p), 0]}
          t={t}
          passed={0}
        />
      </Stage>
      <Figure label="ผ่านแล้ว" unit="/ 300+" size={200} color={RISK}>
        0
      </Figure>
    </AbsoluteFill>
  );
};

// The sunshield seen from above, 21.2 × 14.2 m, at 34 px per metre
const M = 34;
const CENTER = { x: 540, y: 880 };
const KITE: [number, number][] = [
  [0, -10.6],
  [3.55, -4.2],
  [7.1, 1.6],
  [3.6, 6.1],
  [0, 10.6],
  [-3.6, 6.1],
  [-7.1, 1.6],
  [-3.55, -4.2],
];
const PACK: [number, number][] = [
  [0, -1.9],
  [1.8, -1.9],
  [1.8, 0.3],
  [1.8, 1.9],
  [0, 1.9],
  [-1.8, 1.9],
  [-1.8, 0.3],
  [-1.8, -1.9],
];
/** Long ends first, then the sides, as in the real folding order reversed. */
const fold = (x: number, y: number, p: number): [number, number] => {
  const ends = theme.ease.inOut(Math.min(1, p * 2));
  const sides = theme.ease.inOut(Math.max(0, p * 2 - 1));
  return [x * mix(1, 0.27, sides), y * mix(1, 0.17, ends)];
};
const outline = (p: number, scale: number, x: number, y: number) =>
  KITE.map(([a, b], i) => {
    const [u, v] = fold(a, b, p);
    const square = Math.max(0, p * 2 - 1);
    return `${x + mix(u, PACK[i][0], square) * scale},${y + mix(v, PACK[i][1], square) * scale}`;
  }).join(" ");

/** The 178 release mechanisms, spread over the sunshield. */
const LATCHES = (() => {
  const inside = (x: number, y: number) => {
    let hit = false;
    for (let i = 0, j = KITE.length - 1; i < KITE.length; j = i++) {
      const [a, b] = KITE[i];
      const [c, d] = KITE[j];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
    }
    return hit;
  };
  const list: [number, number][] = [];
  for (let i = 0; list.length < 178; i++) {
    const x = (random(`lx${i}`) - 0.5) * 14;
    const y = (random(`ly${i}`) - 0.5) * 21;
    if (!inside(x * 1.06, y * 1.06)) continue;
    if (list.some(([a, b]) => Math.hypot(a - x, b - y) < 0.72)) continue;
    list.push([x, y]);
  }
  return list.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
})();
const latchDots = (
  p: number,
  scale: number,
  x: number,
  y: number,
  t: number,
  open = 0,
): Dot[] =>
  LATCHES.map(([a, b], i) => {
    const [u, v] = fold(a, b, p);
    const done = i < open;
    const flash = done ? Math.max(0, 1 - (open - i) / 16) : 0;
    return {
      x: x + u * scale,
      y: y + v * scale,
      r:
        (done ? 5 + flash * 9 : 5 + 1.6 * Math.sin(t * 7 + i * 2.4)) *
        Math.min(1, scale / M) ** 0.4 *
        mix(1, 0.72, p),
      color: done ? gold : risk,
    };
  });

/** 3.4–9.85 s. Too wide for the rocket, so it is folded until it fits. */
const Fold: Scene = ({ start }) => {
  const t = useClipTime(start);
  const draw = ramp(t, 3.45, 4.5, theme.ease.inOut);
  const ring = ramp(t, 4.5, 5.2, theme.ease.out);
  const p = ramp(t, 6.3, 7.9);
  const fits = ramp(t, 7.75, 7.95);
  const go = ramp(t, 8.25, 9.85, Easing.bezier(0.5, 0, 0.9, 0.6));
  const y = CENTER.y - go * 900;
  const scale =
    M * mix(1, 1.9, ramp(t, 7.9, 8.3, theme.ease.out)) * mix(1, 0.5, go);
  const shape = outline(p, scale, CENTER.x, y);
  return (
    <AbsoluteFill>
      <Overlay>
        {/* Blueprint grid: one square is one metre */}
        <g stroke="#3C5D8F" strokeWidth={1.5} opacity={0.34 * (1 - go)}>
          {new Array(31).fill(0).map((_, i) => (
            <line
              key={`v${i}`}
              x1={(i - 15) * M + 540}
              x2={(i - 15) * M + 540}
              y1={520}
              y2={1240}
            />
          ))}
          {new Array(22).fill(0).map((_, i) => (
            <line
              key={`h${i}`}
              x1={0}
              x2={1080}
              y1={CENTER.y + (i - 10.5) * M}
              y2={CENTER.y + (i - 10.5) * M}
            />
          ))}
        </g>
        <polygon
          points={shape}
          fill="#B9C6E4"
          fillOpacity={0.16 * draw}
          stroke="#E6EDFB"
          strokeWidth={5}
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={draw < 1 ? `${draw} 2` : undefined}
        />
        <circle
          cx={CENTER.x}
          cy={y}
          r={2.7 * scale * ring}
          fill="none"
          stroke={fits > 0 ? GOLD : RISK}
          strokeWidth={9}
        />
      </Overlay>
      <Stage environment={0.1}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="webb-fold" count={420} drift={t * 0.3 + go * 2} />
        <Dots
          dots={latchDots(p, scale, CENTER.x, y, t).map((d) => ({
            ...d,
            r: d.r * draw,
          }))}
          z={0}
        />
      </Stage>
      <Figure
        label={p < 1 ? "แผ่นบังแดดตอนกาง ยาว" : "หัวจรวดกว้าง"}
        unit="เมตร"
        size={210}
        opacity={ramp(t, 3.5, 3.7) * (1 - ramp(t, 8.3, 8.6))}
      >
        {p < 1 ? (draw * 21.2).toFixed(1) : "5.4"}
      </Figure>
      <Tag
        x={CENTER.x + 130}
        y={CENTER.y - 235}
        align="left"
        size={40}
        color={RISK}
        opacity={ring * (1 - ramp(t, 6.2, 6.4))}
      >
        หัวจรวดกว้าง 5.4 ม.
      </Tag>
      <Tag
        x={540}
        y={1195}
        size={32}
        color={theme.colors.dim}
        opacity={ramp(t, 6.4, 6.7) * (1 - go)}
      >
        ภาพจำลองการพับ
      </Tag>
    </AbsoluteFill>
  );
};

/** A plain two-booster rocket, drawn without any markings. */
const Rocket: React.FC<{ t: number }> = ({ t }) => {
  const white = (
    <meshStandardMaterial color="#E9E7E2" roughness={0.5} metalness={0.05} />
  );
  const nose = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 20; i++) {
      const k = i / 20;
      pts.push(new THREE.Vector2(0.29 * Math.sqrt(1 - k ** 2.2), k * 0.72));
    }
    return new THREE.LatheGeometry(pts, 48);
  }, []);
  const flame = 1 + 0.12 * Math.sin(t * 70) + 0.08 * Math.sin(t * 113);
  return (
    <group>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 3.1, 48]} />
        {white}
      </mesh>
      {/* The fairing is see-through so that the folded load stays visible */}
      <mesh position={[0, 1.95, 0]} renderOrder={2}>
        <cylinderGeometry args={[0.29, 0.29, 0.8, 48, 1, true]} />
        <meshStandardMaterial
          color="#BFD0F2"
          transparent
          opacity={0.26}
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={nose} position={[0, 2.35, 0]} renderOrder={2}>
        <meshStandardMaterial
          color="#BFD0F2"
          transparent
          opacity={0.3}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 2.05, 0]}>
        <boxGeometry args={[0.26, 0.85, 0.2]} />
        <meshStandardMaterial color="#C9CEDB" roughness={0.4} />
      </mesh>
      {new Array(40).fill(0).map((_, i) => (
        <mesh
          key={i}
          position={[
            (random(`rx${i}`) - 0.5) * 0.28,
            1.66 + random(`ry${i}`) * 0.8,
            0.13,
          ]}
          scale={0.013 + 0.004 * Math.sin(t * 7 + i * 2.4)}
        >
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color={RISK} toneMapped={false} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.47, -0.75, 0]}>
          <mesh>
            <cylinderGeometry args={[0.165, 0.165, 2.3, 36]} />
            {white}
          </mesh>
          <mesh position={[0, 1.33, 0]}>
            <coneGeometry args={[0.165, 0.36, 36]} />
            {white}
          </mesh>
          <mesh
            position={[0, -1.15 - 0.9 * flame, 0]}
            rotation={[Math.PI, 0, 0]}
          >
            <coneGeometry args={[0.2, 1.8 * flame, 28, 1, true]} />
            <meshBasicMaterial
              color="#FFD27A"
              transparent
              opacity={0.9}
              toneMapped={false}
            />
          </mesh>
          <mesh
            position={[0, -1.15 - 0.45 * flame, 0]}
            rotation={[Math.PI, 0, 0]}
          >
            <coneGeometry args={[0.12, 0.9 * flame, 20, 1, true]} />
            <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -1.55 - 0.5 * flame, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.16, 1.1 * flame, 24, 1, true]} />
        <meshBasicMaterial
          color="#FFE9BE"
          transparent
          opacity={0.75}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

/** 9.85–12.7 s. Lift-off, through the cloud and into the dark. */
const Launch: Scene = ({ start }) => {
  const t = useClipTime(start);
  const climb = ramp(t, 9.85, 12.7, Easing.bezier(0.5, 0, 0.9, 0.7));
  const settle = ramp(t, 9.85, 11.4, theme.ease.out);
  const dark = ramp(t, 11.2, 12.6);
  const puffs: Dot[] = new Array(170).fill(0).map((_, i) => {
    const r = (k: string) => random(`puff-${k}-${i}`);
    const life = (r("l") + t * 1.1) % 1;
    const side = i % 2 ? 1 : -1;
    const shade = 0.5 + r("c") * 0.45 - life * 0.25;
    return {
      x: 540 + side * 81 + (r("x") - 0.5) * (70 + life * 330),
      y: 1470 + life * 620,
      r: 16 + life * 100 * (0.5 + r("s")),
      color: new THREE.Color("#FFD9A8")
        .lerp(new THREE.Color("#8E93A3"), life)
        .multiplyScalar(shade),
    };
  });
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background: `linear-gradient(#0E1B36 ${climb * 40}%, #35568C 70%, #C9A98C)`,
          opacity: 1 - dark,
        }}
      />
      <Stage
        environment={0.3}
        keyLight={[-5, 3, 8]}
        keyColor="#FFE3C2"
        keyIntensity={3}
      >
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        {dark > 0 ? (
          <Stars seed="webb-l" count={400} drift={climb * 4} />
        ) : null}
        <Dots dots={puffs} z={-0.6} />
        <group
          position={[
            Math.sin(t * 61) * 0.012,
            mix(-0.62, -0.3, settle) + climb * 0.18,
            0,
          ]}
          rotation={[0.1, 0, -0.05 * climb]}
          scale={0.62}
        >
          <Rocket t={t} />
        </group>
      </Stage>
      <Figure label="ขึ้นไปกับจรวด" size={170}>
        Ariane 5
      </Figure>
    </AbsoluteFill>
  );
};

/** 12.7–15.9 s. Latch by latch, the sunshield opens. */
const Release: Scene = ({ start }) => {
  const t = useClipTime(start);
  const p = 1 - ramp(t, 13.2, 15.3);
  const open = ramp(t, 13.2, 15.35, Easing.bezier(0.3, 0, 0.6, 1)) * 178;
  const scale = mix(M * 1.9, M, ramp(t, 13, 14.6, theme.ease.inOut));
  return (
    <AbsoluteFill>
      <Overlay>
        <polygon
          points={outline(p, scale, CENTER.x, CENTER.y)}
          fill="#B9C6E4"
          fillOpacity={0.16}
          stroke={open >= 177.5 ? GOLD : "#E6EDFB"}
          strokeWidth={5}
          strokeLinejoin="round"
        />
      </Overlay>
      <Stage environment={0.1}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="webb-fold" count={420} drift={t * 0.3} />
        <Dots dots={latchDots(p, scale, CENTER.x, CENTER.y, t, open)} />
      </Stage>
      <Figure
        label="ยังล็อกอยู่"
        unit="ตัว"
        size={220}
        color={open > 177.5 ? GOLD : RISK}
      >
        {178 - Math.round(open)}
      </Figure>
    </AbsoluteFill>
  );
};

/** 15.9–20.9 s. To scale: the Moon, where people have been, and Webb far beyond it. */
const Far: Scene = ({ start }) => {
  const t = useClipTime(start);
  const EARTH = 1165;
  const WEBB = 545;
  const moon = EARTH - (EARTH - WEBB) * (384400 / 1500000);
  const go = ramp(t, 16.2, 18.6, theme.ease.inOut);
  const back = ramp(t, 19, 20.2, theme.ease.inOut);
  const head = mix(EARTH, WEBB, go);
  return (
    <AbsoluteFill>
      <Stage environment={0.3}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="webb-far" count={600} drift={t * 0.3} />
        <Path3D
          points={[
            new THREE.Vector3(...at(400, EARTH)),
            new THREE.Vector3(...at(400, (EARTH + WEBB) / 2)),
            new THREE.Vector3(...at(400, WEBB)),
          ]}
          to={go}
          radius={0.014}
        />
        <Planet
          texture="earth"
          radius={0.24}
          position={at(400, EARTH, 0.1)}
          rotation={[0.3, t * 0.2, 0]}
        />
        <Planet
          texture="moon-terrain"
          radius={0.075}
          position={at(400, moon, 0.1)}
          rotation={[0, t * 0.1, 0]}
        />
        {go > 0.98 ? (
          <Telescope
            size={1.05}
            position={at(400, WEBB, 0.4)}
            rotation={[0.42, -1.05, 0]}
            t={t}
            passed={POINTS * 0.6}
            points={0.8}
          />
        ) : null}
      </Stage>
      <Overlay>
        {go < 1 ? <Spark x={400} y={head} /> : null}
        {/* The reach of people: it stops at the Moon */}
        <path
          d={`M 330 ${EARTH} L 330 ${mix(EARTH, moon, back)}`}
          stroke={RISK}
          strokeWidth={10}
          strokeLinecap="round"
          opacity={back > 0 ? 1 : 0}
        />
      </Overlay>
      <Tag x={500} y={EARTH} align="left" size={44}>
        โลก
      </Tag>
      <Tag
        x={500}
        y={moon}
        align="left"
        size={44}
        opacity={ramp(t, 16.9, 17.1)}
      >
        ดวงจันทร์
      </Tag>
      <Tag
        x={290}
        y={(EARTH + moon) / 2 - 10}
        align="right"
        size={38}
        color={RISK}
        opacity={ramp(t, 19.4, 19.6)}
      >
        คนเคยไปแค่นี้
      </Tag>
      <Figure
        label="ไกลกว่าดวงจันทร์ราว"
        unit="เท่า"
        size={220}
        opacity={ramp(t, 17.6, 17.8)}
      >
        {Math.max(1, Math.round(go * 3.9))}
      </Figure>
    </AbsoluteFill>
  );
};

const LAYERS = [0, 1, 2, 3, 4];
const layerShape = (() => {
  const s = new THREE.Shape();
  KITE.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
})();
const HOT_Y = 1130;
const COLD_Y = 560;
const level = (c: number) => mix(COLD_Y, HOT_Y, (c + 233) / (85 + 233));

/** 20.9–29.9 s. Heat climbs through five layers and dies on the way. */
const Heat: Scene = ({ start }) => {
  const t = useClipTime(start);
  const spread = ramp(t, 21, 22.1, theme.ease.inOut);
  const sun = ramp(t, 23.6, 24.6);
  const cool = ramp(t, 26.5, 28.9, theme.ease.inOut);
  const scale = ramp(t, 24.9, 25.3);
  const temperature = mix(85, -233, cool);
  const warm = new THREE.Color("#FF6A2B");
  const cold = new THREE.Color("#3C7BE0");
  const pale = new THREE.Color("#C9CEDD");
  const gap = mix(0.1, 0.5, spread);
  const heat: Dot[] = new Array(260).fill(0).map((_, i) => {
    const r = (k: string) => random(`heat-${k}-${i}`);
    const life = (r("l") + t * 0.55) % 1;
    // Most of it turns back at the first layer, a little less at each of the next
    const reach = [0.3, 0.3, 0.3, 0.42, 0.42, 0.54, 0.66][i % 7];
    const y = 1330 - life * 760;
    const top = 1330 - reach * 760;
    const back = Math.max(0, top - y);
    return {
      x: 470 + (r("x") - 0.5) * 560 + back * (r("d") - 0.5) * 2.4,
      y: y < top ? top + back * 0.55 : y,
      r: sun * (3 + r("s") * 4) * Math.max(0, 1 - back / 210),
      color: warm.clone().lerp(new THREE.Color("#FFD27A"), r("c") * 0.7),
    };
  });
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 900px 620px at 44% 78%, rgba(255,120,40,0.5), transparent)",
          opacity: sun * 0.9,
        }}
      />
      <Stage environment={0.5} keyIntensity={2}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="webb-heat" count={360} drift={t * 0.2} />
        <Dots dots={heat} z={-1.2} />
        {LAYERS.map((i) => {
          const tone = warm
            .clone()
            .lerp(cold, i / 4)
            .lerp(pale, 1 - sun);
          return (
            <group
              key={i}
              position={[-0.25, (870 - 960) / -UNIT + (i - 2) * gap - 0.02, 0]}
              rotation={[-1.22, 0, 0.5 + t * 0.03]}
              scale={0.145}
            >
              <mesh geometry={layerShape}>
                <meshStandardMaterial
                  color={tone}
                  emissive={tone}
                  emissiveIntensity={0.25 * sun}
                  roughness={0.35}
                  metalness={0.35}
                  transparent
                  opacity={0.93}
                />
              </mesh>
            </group>
          );
        })}
      </Stage>
      <Overlay>
        <defs>
          <linearGradient id="heat-scale" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#3C7BE0" />
            <stop offset="1" stopColor="#FF6A2B" />
          </linearGradient>
        </defs>
        <g opacity={scale}>
          <rect
            x={960}
            y={COLD_Y}
            width={16}
            height={HOT_Y - COLD_Y}
            rx={8}
            fill="url(#heat-scale)"
          />
          <line
            x1={935}
            x2={1000}
            y1={level(-89.2)}
            y2={level(-89.2)}
            stroke="#FFFFFF"
            strokeWidth={4}
            opacity={ramp(-temperature, 70, 90)}
          />
          <Spark x={968} y={level(temperature)} r={58} />
        </g>
      </Overlay>
      <Tag
        x={925}
        y={level(temperature)}
        align="right"
        size={60}
        opacity={scale}
      >
        {`${Math.round(temperature)}°`.replace("-", "−")}
      </Tag>
      <Figure
        label="เย็นกว่าสถิติหนาวสุดของโลก"
        size={200}
        opacity={ramp(t, 27.9, 28.2)}
      >
        −89°
      </Figure>
      <Tag x={540} y={1600} size={32} color={theme.colors.dim}>
        ระยะห่างแต่ละชั้นขยายให้เห็นชัด
      </Tag>
    </AbsoluteFill>
  );
};

// 18 hexagons in columns of 3, 4, 4 (the centre is open), 4 and 3; 1.32 m across
const FLAT = 1.32;
const SIDE = FLAT / Math.sqrt(3);
const HEXES = [3, 4, 5, 4, 3].flatMap((n, c) =>
  new Array(n)
    .fill(0)
    .map((_, i) => ({
      x: (c - 2) * SIDE * 1.5,
      y: (i - (n - 1) / 2) * FLAT,
      wing: c === 0 || c === 4,
    }))
    .filter(({ x, y }) => x !== 0 || y !== 0),
);

/** 29.9–35.1 s. Eighteen segments become one mirror, beside a person. */
const Mirror: Scene = ({ start }) => {
  const t = useClipTime(start);
  const K = 0.38; // scene units per metre
  const aside = ramp(t, 33.2, 33.9, theme.ease.inOut);
  const sheen = ramp(t, 32.3, 33.4, theme.ease.inOut);
  return (
    <AbsoluteFill>
      <Stage
        environment={0.9}
        keyLight={[mix(-8, 9, sheen), 4, 7]}
        keyColor="#FFF0CF"
        keyIntensity={4}
      >
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="webb-mirror" count={420} drift={t * 0.3} />
        <group
          position={[mix(0, 0.35, aside), 0.33, 0]}
          rotation={[0, Math.sin((t - 30) * 0.7) * 0.16, 0]}
        >
          {HEXES.map(({ x, y, wing }, i) => {
            const from = wing ? 31.5 : 29.5 + i * 0.07;
            const p = ramp(t, from, from + 0.75, theme.ease.out);
            const far = mix(wing ? 1.35 : 1.9, 1, p);
            return (
              <mesh
                key={i}
                position={[
                  x * K * far,
                  y * K * far,
                  mix(wing ? -1.2 : 5, 0, p),
                ]}
                rotation={[
                  Math.PI / 2 + (1 - p) * (random(`h${i}`) - 0.5) * 2,
                  Math.PI / 6,
                  (1 - p) * (wing ? Math.sign(x) * 1.2 : 1),
                ]}
                visible={p > 0}
              >
                <cylinderGeometry
                  args={[SIDE * K * 0.975, SIDE * K * 0.975, 0.05, 6]}
                />
                <meshStandardMaterial
                  color="#F5B540"
                  metalness={0.92}
                  roughness={0.2 + random(`q${i}`) * 0.07}
                  flatShading
                />
              </mesh>
            );
          })}
        </group>
      </Stage>
      <Overlay>
        <g opacity={aside}>
          <Person x={130} y={1232} height={1.7 * K * UNIT} fill="#FFFFFF" />
          <path
            d={`M 196 ${868 - 3.3 * K * UNIT} V ${868 + 3.3 * K * UNIT}`}
            stroke={theme.colors.text}
            strokeWidth={5}
            pathLength={1}
            strokeDasharray={`${ramp(t, 33.7, 34.4)} 2`}
          />
        </g>
      </Overlay>
      <Figure
        label="กว้างกว่ากระจกของกล้อง Hubble"
        unit="เท่า"
        size={210}
        opacity={ramp(t, 33.7, 33.9)}
      >
        2.7
      </Figure>
    </AbsoluteFill>
  );
};

/** 35.1–39.05 s. One by one, every red point turns gold. */
const Passed: Scene = ({ start }) => {
  const t = useClipTime(start);
  const p = ramp(t, 35.3, 38.4, Easing.bezier(0.45, 0, 0.4, 1));
  const turn = ramp(t, 35.1, 39.05);
  return (
    <AbsoluteFill>
      <Stage environment={mix(0.3, 0.6, p)} keyIntensity={3.4}>
        <Camera position={[0, 0.2, 11]} target={[0, 0.25, 0]} fov={32} />
        <Stars seed="webb" count={600} drift={t * 0.4} />
        <Telescope
          size={4.3}
          position={[-0.15, 0.62, 0]}
          rotation={[0.42, mix(-1.3, -2, turn), 0]}
          t={t}
          passed={p * POINTS}
        />
      </Stage>
      <Figure
        label="ผ่านแล้ว"
        unit={p < 1 ? "/ 300+" : "จุด"}
        size={200}
        color={p > 0.02 ? GOLD : RISK}
      >
        {Math.round(p * POINTS)}
        {p === 1 ? "+" : ""}
      </Figure>
    </AbsoluteFill>
  );
};

type Galaxy = {
  x: number;
  y: number;
  r: number;
  a: number;
  q: number;
  c: string;
};
const GALAXIES: Galaxy[] = new Array(230).fill(0).map((_, i) => {
  const r = (k: string) => random(`galaxy-${k}-${i}`);
  return {
    x: (r("x") - 0.5) * 1500,
    y: (r("y") - 0.5) * 2300,
    r: 7 + r("r") ** 5 * 74,
    a: r("a") * 180,
    q: 0.28 + r("q") * 0.72,
    c: ["#FFD9A0", "#FFB27A", "#CFE0FF", "#FFF2DC", "#FF8F6B"][
      Math.floor(r("c") * 5)
    ],
  };
});

/** 39.05–44.5 s. The gold points become far galaxies (drawn, not a photograph). */
const Deep: Scene = ({ start }) => {
  const t = useClipTime(start);
  const open = ramp(t, 39.05, 40.6, theme.ease.out);
  const drift = 1 + (t - 39.05) * 0.012;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          {["#FFD9A0", "#FFB27A", "#CFE0FF", "#FFF2DC", "#FF8F6B"].map(
            (c, i) => (
              <radialGradient key={c} id={`galaxy${i}`}>
                <stop offset="0" stopColor="#FFFFFF" />
                <stop offset="0.16" stopColor={c} />
                <stop offset="0.45" stopColor={c} stopOpacity={0.35} />
                <stop offset="1" stopColor={c} stopOpacity={0} />
              </radialGradient>
            ),
          )}
        </defs>
        {GALAXIES.map((g, i) => {
          const depth = drift + (g.r / 80) * (t - 39) * 0.02;
          const show = ramp(
            t,
            39.05 + (i % 26) * 0.04,
            39.35 + (i % 26) * 0.04,
          );
          const id = [
            "#FFD9A0",
            "#FFB27A",
            "#CFE0FF",
            "#FFF2DC",
            "#FF8F6B",
          ].indexOf(g.c);
          return (
            <ellipse
              key={i}
              rx={g.r * mix(0.3, 1, show)}
              ry={g.r * g.q * mix(0.3, 1, show)}
              fill={`url(#galaxy${id})`}
              opacity={show}
              transform={`translate(${540 + g.x * depth * mix(0.55, 1, open)} ${860 + g.y * depth * mix(0.55, 1, open)}) rotate(${g.a})`}
            />
          );
        })}
      </svg>
      <Stage environment={0.5} keyIntensity={3.4}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Telescope
          size={mix(4.3, 2.5, open)}
          position={at(mix(498, 540, open), mix(787, 800, open), 0)}
          rotation={[0.42, -2 - (t - 39) * 0.04, 0]}
          t={t}
          passed={POINTS}
        />
      </Stage>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(transparent 960px, rgba(4,6,11,0.82) 1230px)",
          opacity: ramp(t, 41.8, 42.3),
        }}
      />
      <EndCard
        t={t}
        from={42}
        question="อยากให้มันส่องที่ไหน?"
        credit="โมเดล 3D: NASA · ภาพกาแล็กซีเป็นภาพวาด"
      />
    </AbsoluteFill>
  );
};

// Seconds. Cuts sit just before the phrase they belong to in captions/webb.json.
export const webbCuts = [
  { name: "Hook", from: 0, to: 3.4, Scene: Hook },
  { name: "Fold", from: 3.4, to: 9.85, Scene: Fold },
  { name: "Launch", from: 9.85, to: 12.7, Scene: Launch },
  { name: "Release", from: 12.7, to: 15.9, Scene: Release },
  { name: "Far", from: 15.9, to: 20.9, Scene: Far },
  { name: "Heat", from: 20.9, to: 29.9, Scene: Heat },
  { name: "Mirror", from: 29.9, to: 35.1, Scene: Mirror },
  { name: "Passed", from: 35.1, to: 39.05, Scene: Passed },
  { name: "Deep", from: 39.05, to: 44.5, Scene: Deep },
];
