import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Caption, Counter, Reveal } from "../components/Overlay";
import { Probe, Wind } from "../components/Probe";
import { Stars } from "../components/Space";
import { Camera, Stage } from "../components/Stage";
import { Sun } from "../components/Sun";
import { clamp, theme } from "../theme";

const drift = (frame: number, length: number) =>
  interpolate(frame, [0, length], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });

/** 13–17.5 s. The sun's view of the heat shield. */
export const Front: React.FC = () => {
  const frame = useCurrentFrame();
  const p = drift(frame, 135);
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 90% 60% at 50% 62%, #4A1A08 0%, #1B0B0A 55%, #07060A 100%)",
      }}
    >
      <Stage
        environment={0.12}
        keyLight={[2, 2, 9]}
        keyColor="#FF9A45"
        keyIntensity={0.75}
        rimLight={[-7, 2, -3]}
        rimColor="#FF6A2A"
        rimIntensity={5}
      >
        <Camera
          position={[5.4 - p * 2.4, 1.7 - p * 0.7, 9.4 - p * 0.9]}
          target={[0.25, 0.85, 0]}
          fov={36}
        />
        <group rotation={[0, Math.PI / 2, 0]}>
          <Wind
            time={frame / 30}
            speed={12}
            count={170}
            length={0.7}
            spread={9}
            reach={9}
            opacity={0.5}
            color="#FF9A4A"
          />
        </group>
        <Probe
          sun={[0.12, 0.02, 1]}
          position={[0.1, -0.1, 0]}
          scale={1.02}
          roll={0.1}
          heat={{ time: frame / 30, power: 0.4 + p * 0.4 }}
        />
      </Stage>
      <Caption
        label="หน้าโล่กันความร้อน ทนได้ราว"
        figure={<Counter from={200} to={1370} at={7} frames={30} />}
        unit="°C"
        line="ทั้งที่โล่หนาแค่ 11 เซนติเมตร"
        until={133}
      />
    </AbsoluteFill>
  );
};

/** 17.5–22 s. Behind the shield, which eclipses the sun. */
export const Behind: React.FC = () => {
  const frame = useCurrentFrame();
  const p = drift(frame, 135);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage
        environment={0.14}
        keyLight={[3, 5, 8]}
        keyColor="#9CC4FF"
        keyIntensity={2.3}
        rimLight={[0, 0, -8]}
        rimColor="#FFB060"
        rimIntensity={5}
      >
        <Camera
          position={[1.5 - p * 1.1, 1.3 - p * 0.55, 9.4 - p * 0.9]}
          target={[0, 0.75, 0]}
          fov={36}
        />
        <Stars count={260} seed="behind" />
        <Sun
          radius={2.5}
          time={17 + frame / 30}
          position={[-0.9 + p * 0.55, -1.35 + p * 0.25, -11]}
        />
        <Probe
          sun={[-0.04, -0.03, -1]}
          position={[0, -0.55, 0]}
          scale={1.3}
          roll={0.2 + p * 0.1}
        />
      </Stage>
      <Caption
        label="แต่หลังโล่ เครื่องมืออยู่ที่ราว"
        figure={<Counter from={1370} to={29} at={4} frames={26} />}
        unit="°C"
        line="พอ ๆ กับอุณหภูมิห้อง"
        until={133}
        figureColor="#9CC4FF"
      />
    </AbsoluteFill>
  );
};

export const TURNS = 30;
const STEPS = 72;
/** Ellipse with the sun at one focus, shrinking and turning a little each time. Not real orbital data. */
const orbitPoint = (t: number) => {
  const k = Math.min(1, t / TURNS);
  const a = 4.3 - 1.5 * k;
  const near = 1.75 - 0.3 * k;
  const e = 1 - near / a;
  const angle = t * Math.PI * 2;
  const r = (a * (1 - e * e)) / (1 + e * Math.cos(angle));
  const tilt = angle + 2.1 + k * 1.1;
  return new THREE.Vector3(r * Math.cos(tilt), r * Math.sin(tilt), 0);
};

export const Orbits: React.FC<{ turns: number }> = ({ turns }) => {
  const line = useMemo(() => {
    const points = new Array(TURNS * STEPS + 1)
      .fill(0)
      .map((_, i) => orbitPoint(i / STEPS));
    return new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({
        color: "#FFC98A",
        transparent: true,
        opacity: 0.42,
      }),
    );
  }, []);
  line.geometry.setDrawRange(0, Math.floor(turns * STEPS) + 1);
  return (
    <>
      <primitive object={line} />
      <mesh position={orbitPoint(turns)}>
        <sphereGeometry args={[0.075, 24, 24]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
    </>
  );
};

/** 22–26.5 s. Thirty passes drawn as the counter runs. */
export const Passes: React.FC = () => {
  const frame = useCurrentFrame();
  const p = drift(frame, 135);
  const turns = interpolate(frame, [7, 92], [0, TURNS], {
    ...clamp,
    easing: theme.ease.inOut,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage>
        <Camera
          position={[0, 1.4, 17.5 - p * 1.6]}
          target={[0, 1.4, 0]}
          fov={36}
        />
        <Stars seed="passes" />
        <group
          rotation={[-0.75, 0.12, 0.1 + p * 0.12]}
          position={[-1.1, 0, 0]}
          scale={0.74}
        >
          <Orbits turns={turns} />
        </group>
        <Sun radius={0.7} time={22 + frame / 30} position={[-1.1, 0, 0]} />
      </Stage>
      <Caption
        label="เฉียดดวงอาทิตย์มาแล้ว"
        figure={Math.floor(turns)}
        unit="รอบ"
        line="ล่าสุดเมื่อต้นธันวาคม 2026"
        until={133}
      />
    </AbsoluteFill>
  );
};

/** 26.5–30 s. The open question, then the credit. */
export const Ending: React.FC = () => {
  const frame = useCurrentFrame();
  const p = drift(frame, 105);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage>
        <Camera position={[0, 0, 14 - p * 0.9]} target={[0, 0, 0]} fov={34} />

        <Sun radius={3.1} time={26 + frame / 30} position={[0, -2, 0]} />
      </Stage>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(transparent 62%, rgba(4,6,11,0.88) 76%, #04060B 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 84,
          right: 84,
          top: 236,
          textShadow: "0 4px 30px rgba(4,6,11,0.8)",
        }}
      >
        <Reveal at={3}>
          <div
            style={{
              fontSize: 62,
              fontWeight: 500,
              color: theme.colors.text,
              lineHeight: 1.35,
            }}
          >
            ปริศนาที่ยังไม่มีคำตอบแน่ชัด
          </div>
        </Reveal>
        <Reveal at={9}>
          <div
            style={{
              whiteSpace: "nowrap",
              fontSize: 76,
              fontWeight: 800,
              color: theme.colors.hero,
              lineHeight: 1.3,
            }}
          >
            ทำไมบรรยากาศดวงอาทิตย์
            <br />
            ร้อนกว่าผิวของมัน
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
          โมเดล 3D: NASA ภาพดวงอาทิตย์จำลองขึ้น
          <br />
          <span style={{ color: theme.colors.dim }}>
            NASA ไม่ได้จัดทำหรือรับรองคลิปนี้
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
