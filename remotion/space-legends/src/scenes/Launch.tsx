import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { Camera, Stage } from "../components/Stage";
import { Flame, Stars } from "../components/Space";
import { Model } from "../components/Model";
import { Caption, Counter, Reveal } from "../components/Overlay";
import { clamp, theme } from "../theme";

const SHIP = 12;

const Engines: React.FC<{ frame: number; power: number; length: number }> = ({
  frame,
  power,
  length,
}) => {
  const flicker = 0.94 + random(`flicker${frame}`) * 0.12;
  return (
    <group position={[0, 0.12, 0]}>
      <Flame
        time={frame / 30}
        power={power * flicker}
        width={2.6}
        length={length}
      />
      <Flame
        time={frame / 30 + 9}
        power={power * flicker * 0.7}
        width={1.5}
        length={length * 0.7}
        rotationY={0.5}
      />
      <pointLight
        position={[0, -0.9, 1.2]}
        color="#FF9A3D"
        intensity={60 * power * flicker}
        distance={9}
      />
    </group>
  );
};

/** 0–3 s. Starts in the engine fire, then whips up the full height of the rocket. */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const tilt = interpolate(frame, [4, 62], [0, 1], {
    ...clamp,
    easing: theme.ease.inOut,
  });
  const lift = interpolate(frame, [40, 90], [0, 1.5], {
    ...clamp,
    easing: theme.ease.in,
  });
  const shake = (axis: string) =>
    (random(`${axis}${frame}`) - 0.5) * 0.045 * (1 - tilt * 0.6);
  return (
    <AbsoluteFill
      style={{ background: "linear-gradient(#04060B 30%, #1B0F0A 100%)" }}
    >
      <Stage environment={0.16} keyIntensity={2.2} rimIntensity={5}>
        <Camera
          position={[2.1 + tilt * 1.5, 0.35 - tilt * 0.9, 4.2 + tilt * 5.2]}
          target={[
            -0.8 - tilt * 0.9 + shake("x"),
            0.5 + tilt * 5.9 + shake("y"),
            0,
          ]}
          fov={42 + tilt * 14}
          roll={0.05 * (1 - tilt)}
        />
        <Stars />
        <group position={[0, lift, 0]}>
          <Model name="saturn-v" size={SHIP} origin="base" />
          <Engines
            frame={frame}
            power={interpolate(frame, [0, 10], [0.85, 1.2], clamp)}
            length={4.6}
          />
        </group>
      </Stage>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(rgba(4,6,11,0.8), rgba(4,6,11,0.45) 32%, transparent 46%)",
        }}
      />
      <div style={{ position: "absolute", left: 84, right: 60, top: 250 }}>
        <Reveal at={-8} until={88}>
          <div
            style={{
              fontSize: 124,
              fontWeight: 800,
              lineHeight: 1.24,
              color: theme.colors.text,
            }}
          >
            สูงเท่าตึก
            <br />
            36 ชั้น
          </div>
        </Reveal>
        <Reveal at={43} until={88}>
          <div
            style={{
              fontSize: 156,
              fontWeight: 800,
              lineHeight: 1.3,
              color: theme.colors.hero,
            }}
          >
            แต่บินได้
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** 3–8 s. The whole rocket, climbing. */
export const SaturnV: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 150], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 90% 50% at 60% 82%, #3A1B0C, transparent), linear-gradient(#04060B, #0A101E)",
      }}
    >
      <Stage environment={0.3} keyIntensity={3.4} rimIntensity={6}>
        <Camera
          position={[6 - p * 9, 3 + p * 2, 27 + p * 2]}
          target={[-1.7, 7.4, 0]}
          fov={38}
          roll={0.1 + p * 0.03}
        />
        <Stars drift={frame * 1.5} stretch={16 - p * 6} />
        <group
          position={[0.6, Math.sin(frame / 22) * 0.12, 0]}
          rotation={[0, frame * 0.008, 0]}
        >
          <Model name="saturn-v" size={SHIP} origin="base" />
        </group>
        <group position={[0.6, Math.sin(frame / 22) * 0.12, 0]}>
          <Engines frame={frame} power={1.15} length={6.5} />
        </group>
      </Stage>
      <Caption
        label="จรวด Saturn V"
        figure={<Counter to={111} at={6} />}
        unit="เมตร"
        line="พามนุษย์ไปดวงจันทร์"
        until={148}
      />
    </AbsoluteFill>
  );
};
