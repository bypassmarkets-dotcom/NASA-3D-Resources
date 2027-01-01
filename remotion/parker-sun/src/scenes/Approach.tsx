import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Caption, Reveal } from "../components/Overlay";
import { Probe, Wind } from "../components/Probe";
import { Stars } from "../components/Space";
import { Camera, Stage, type Vec3 } from "../components/Stage";
import { Sun } from "../components/Sun";
import { clamp, theme } from "../theme";

const drift = (frame: number, length: number) =>
  interpolate(frame, [0, length], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });

/** 0–3 s. The probe against a sun that fills the frame. */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const p = drift(frame, 100);
  const sun: Vec3 = [-0.62, -0.42, -0.66];
  const line = { fontWeight: 800, lineHeight: 1.26 } as const;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage
        environment={0.16}
        keyLight={[-6, -4, -5]}
        keyColor="#FFB060"
        keyIntensity={7}
        rimLight={[5, 5, 8]}
        rimColor="#FFD9B0"
        rimIntensity={0.9}
      >
        <Camera
          position={[0.4 - p * 0.8, 0.5, 11 - p * 1.9]}
          target={[0, 0.55, 0]}
          fov={34}
          roll={0.05 - p * 0.07}
        />
        <Sun radius={11} time={frame / 30} position={[-7.5, -6.5, -17]} />
        <Probe
          sun={sun}
          position={[0.3 - p * 0.3, -1 - p * 0.1, 0]}
          scale={0.86}
          roll={0.5 + p * 0.16}
        />
      </Stage>
      <div
        style={{
          position: "absolute",
          left: 84,
          right: 84,
          top: 236,
          textShadow: "0 4px 30px rgba(4,6,11,0.75)",
        }}
      >
        <div style={{ ...line, fontSize: 92, color: theme.colors.text }}>
          ยานลำนี้
        </div>
        <div
          style={{
            ...line,
            fontSize: 132,
            whiteSpace: "nowrap",
            color: theme.colors.hero,
          }}
        >
          แตะดวงอาทิตย์
        </div>
        <Reveal at={44}>
          <div style={{ ...line, fontSize: 104, color: theme.colors.text }}>
            แล้วไม่ละลาย
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** 3–8 s. Upright probe descending, shield down, towards the sun's edge. */
export const Distance: React.FC = () => {
  const frame = useCurrentFrame();
  const p = drift(frame, 150);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage
        environment={0.2}
        keyLight={[-1, -8, 2]}
        keyColor="#FFAA55"
        keyIntensity={6}
        rimLight={[6, 5, 5]}
        rimColor="#AFC6FF"
        rimIntensity={1.5}
      >
        <Camera
          position={[1.6 - p * 3.2, 1.2, 13.4 - p * 1.4]}
          target={[0, 0.3, 0]}
          fov={34}
        />
        <Stars drift={frame * 0.02} seed="distance" />
        <Sun
          radius={16}
          time={4 + frame / 30}
          position={[0, -24.5 + p * 2.6, -9]}
        />
        <group rotation={[0, 0, Math.PI / 2]} position={[0, -1, -2]}>
          <Wind time={frame / 30} speed={3.5} opacity={0.35} length={0.8} />
        </group>
        <Probe
          sun={[0.06, -1, -0.16]}
          position={[0, 0.3 - p * 0.95, 0]}
          scale={1.1}
          roll={0.35 + p * 0.5}
        />
      </Stage>
      <Caption
        label="Parker Solar Probe ห่างผิวดวงอาทิตย์"
        figure="6.2"
        unit="ล้าน กม."
        line="ไม่มียานลำไหนเคยเข้าใกล้กว่านี้"
        until={148}
      />
    </AbsoluteFill>
  );
};

/** 8–13 s. Sideways past the sun; the streaks carry the speed. */
export const Speed: React.FC = () => {
  const frame = useCurrentFrame();
  const p = drift(frame, 150);
  const shake = (k: number) =>
    Math.sin(frame * 1.9 + k) * 0.012 + Math.sin(frame * 3.1 + k * 2) * 0.008;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage
        environment={0.2}
        keyLight={[-3, -7, 1]}
        keyColor="#FFAA55"
        keyIntensity={6}
        rimLight={[5, 5, 6]}
        rimColor="#CFE0FF"
        rimIntensity={1.7}
      >
        <Camera
          position={[-3.4 + p * 5 + shake(0), 0.8 + shake(2), 9.2]}
          target={[0.1 + shake(1), 0.9, 0]}
          fov={38}
          roll={-0.13 + p * 0.06}
        />
        <Stars drift={0} seed="speed" />
        <Sun
          radius={20}
          time={9 + frame / 12}
          position={[6 - p * 12, -24.6, -11]}
        />
        <group rotation={[0, Math.PI, 0]}>
          <Wind
            time={frame / 30}
            speed={44}
            count={240}
            length={4.4}
            spread={12}
            reach={46}
            opacity={0.5}
          />
        </group>
        <Probe
          sun={[-0.3, -1, -0.45]}
          position={[0.15, -0.35, 0]}
          scale={0.95}
          roll={1.1 + p * 0.3}
        />
      </Stage>
      <Caption
        label="เร็วที่สุดเท่าที่มนุษย์เคยสร้าง"
        figure="690,000"
        figureSize={204}
        line="กิโลเมตรต่อชั่วโมง โดยประมาณ"
        until={148}
      />
    </AbsoluteFill>
  );
};
