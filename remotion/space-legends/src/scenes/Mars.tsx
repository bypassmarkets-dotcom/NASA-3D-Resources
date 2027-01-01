import { useLoader } from "@react-three/fiber";
import React, { useMemo } from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";
import * as THREE from "three";
import { Camera, Stage } from "../components/Stage";
import { Stars } from "../components/Space";
import { Model } from "../components/Model";
import { Caption, Reveal } from "../components/Overlay";
import { clamp, theme } from "../theme";

const ease = (x: number) => x * x * (3 - 2 * x);
// Integer hash: the terrain samples it millions of times, too many for random()
const at = (a: number, b: number) => {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise2 = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = ease(x - xi);
  const v = ease(y - yi);
  const top = at(xi, yi) * (1 - u) + at(xi + 1, yi) * u;
  const bottom = at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u;
  return top * (1 - v) + bottom * v;
};
export const groundHeight = (x: number, z: number) => {
  // Flat where the wheels stand, rougher further out
  const away = Math.min(1, Math.max(0, (Math.hypot(x, z) - 2.4) / 6));
  return (
    (noise2(x * 2.2, z * 2.2) - 0.5) * 0.07 +
    (noise2(x * 9, z * 9) - 0.5) * 0.025 +
    (noise2(x * 0.35 + 40, z * 0.35) - 0.4) * 1.3 * away
  );
};

export const Terrain: React.FC = () => {
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(60, 60, 300, 300).rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const color = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, groundHeight(x, z));
      color
        .set("#8E4A2A")
        .lerp(new THREE.Color("#C87F4E"), noise2(x * 1.3 + 9, z * 1.3))
        .toArray(colors, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  const rocks = useMemo(
    () =>
      new Array(170).fill(0).flatMap((_, i) => {
        const r = (k: string) => random(`rock${k}${i}`);
        const x = (r("x") - 0.5) * 22;
        const z = 5 - r("z") * 24;
        if (Math.hypot(x, z) < 2.3) return [];
        const s = 0.04 + r("s") ** 3 * 0.32;
        const g = new THREE.IcosahedronGeometry(1, 1);
        const pos = g.attributes.position;
        for (let v = 0; v < pos.count; v++) {
          // Key by position so that duplicated vertices move together
          const key = [pos.getX(v), pos.getY(v), pos.getZ(v)]
            .map((n) => n.toFixed(2))
            .join();
          const k = 0.72 + random(`${i}${key}`) * 0.5;
          pos.setXYZ(
            v,
            pos.getX(v) * k,
            pos.getY(v) * k * 0.7,
            pos.getZ(v) * k,
          );
        }
        g.computeVertexNormals();
        return [
          {
            g,
            s,
            turn: r("t") * 6,
            at: [x, groundHeight(x, z) + s * 0.2, z] as const,
          },
        ];
      }),
    [],
  );

  return (
    <>
      <mesh geometry={ground} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      {rocks.map((rock, i) => (
        <mesh
          key={i}
          geometry={rock.g}
          position={[...rock.at]}
          rotation={[0, rock.turn, 0]}
          scale={rock.s}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#7D4A33" roughness={1} flatShading />
        </mesh>
      ))}
    </>
  );
};

/** 22–26.5 s. Uses the animation that ships inside the model: mast and arm unfold. */
export const Perseverance: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 135], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });
  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(#1A0E0B 0%, #5A3322 30%, #C68A5C 56%, #C68A5C 100%)",
      }}
    >
      <Stage
        shadows
        environment={0.35}
        keyLight={[6, 6.5, 4]}
        keyColor="#FFE2BD"
        keyIntensity={4}
        rimLight={[-6, 3, -5]}
        rimColor="#FFB98A"
        rimIntensity={2}
      >
        <fog attach="fog" args={["#C68A5C", 9, 30]} />
        <Camera
          position={[4.6 - p * 1.9, 1.15 + p * 0.5, 7.6 - p * 0.5]}
          target={[0, 1.6, 0]}
          fov={36}
        />
        <Terrain />
        <Model
          name="perseverance"
          size={2.75}
          origin="base"
          time={interpolate(frame, [0, 125], [1, 20], clamp)}
          castShadow
        />
      </Stage>
      <Caption
        label="Perseverance"
        figure="2021"
        line="ลงจอดบนดาวอังคาร"
        until={133}
      />
    </AbsoluteFill>
  );
};

const MarsGlobe: React.FC<{ turn: number }> = ({ turn }) => {
  const map = useLoader(THREE.TextureLoader, staticFile("images/mars.jpg"));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return (
    <mesh rotation={[0.25, turn, 0.1]}>
      <sphereGeometry args={[2.45, 96, 96]} />
      <meshStandardMaterial
        map={map}
        roughness={1}
        bumpMap={map}
        bumpScale={1.5}
      />
    </mesh>
  );
};

/** 26.5–30 s. One question, then the credit. */
export const Ending: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 105], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage
        environment={0.03}
        keyLight={[7, 4, 4]}
        keyIntensity={3.6}
        rimIntensity={0.8}
      >
        <Camera position={[0, 0, 14 - p * 0.8]} target={[0, 0, 0]} fov={32} />
        <Stars seed="ending" />
        <group position={[0, -1.3, 0]}>
          <MarsGlobe turn={1 + p * 0.5} />
        </group>
      </Stage>
      <div style={{ position: "absolute", left: 84, right: 84, top: 250 }}>
        <Reveal at={3}>
          <div
            style={{
              fontSize: 66,
              fontWeight: 500,
              color: theme.colors.text,
              lineHeight: 1.35,
            }}
          >
            ถ้าได้ตั๋วไปอวกาศ 1 ใบ
          </div>
        </Reveal>
        <Reveal at={10}>
          <div
            style={{
              fontSize: 136,
              fontWeight: 800,
              color: theme.colors.hero,
              lineHeight: 1.3,
            }}
          >
            คุณจะไปไหน
          </div>
        </Reveal>
      </div>
      <Reveal
        at={20}
        style={{ position: "absolute", left: 84, right: 84, bottom: 330 }}
      >
        <div
          style={{
            fontSize: 40,
            fontWeight: 500,
            color: theme.colors.text,
            lineHeight: 1.45,
          }}
        >
          โมเดล 3D และภาพถ่าย: NASA
          <br />
          <span style={{ color: theme.colors.dim }}>
            NASA ไม่ได้จัดทำหรือรับรองคลิปนี้
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
