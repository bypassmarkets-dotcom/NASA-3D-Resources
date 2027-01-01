import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Model } from "../../components/Model";
import { Caption, Counter } from "../../components/Overlay";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { clamp, theme } from "../../theme";

/** 0–3.7 s. A message leaves, and the clock runs until the answer could be back. */
export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [0, 3.7 * fps], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });
  // Lands on 48 as the voice says "2 days"
  const hours = Math.round(interpolate(frame, [0, 2.9 * fps], [1, 48], clamp));
  return (
    <AbsoluteFill>
      <Stage environment={0.5} keyLight={[-5, 4, 6]} keyIntensity={4.6}>
        <Camera position={[0, 0, 11 + p * 1.6]} target={[0, 0, 0]} fov={32} />
        <Stars seed="v" count={700} drift={p * 1.5} />
        <group
          position={[0.1, -0.15, 0]}
          rotation={[0.62 - p * 0.1, 0.35 + p * 0.4, 0.22]}
        >
          <Model name="voyager" size={6.4} />
        </group>
      </Stage>
      <div style={{ position: "absolute", left: 84, right: 84, top: 236 }}>
        <div
          style={{
            display: "inline-block",
            padding: "14px 40px 18px",
            borderRadius: "44px 44px 44px 10px",
            backgroundColor: theme.colors.hero,
            color: theme.colors.space,
            fontSize: 62,
            fontWeight: 800,
            lineHeight: 1.35,
            transformOrigin: "0% 100%",
            scale: interpolate(frame, [0, 9], [0.8, 1], {
              ...clamp,
              easing: theme.ease.out,
            }),
          }}
        >
          ยังอยู่ไหม?
        </div>
        <div
          style={{
            marginTop: 18,
            display: "flex",
            alignItems: "baseline",
            gap: 24,
            color: hours === 48 ? theme.colors.hero : theme.colors.text,
            fontWeight: 800,
            fontSize: 210,
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1.12,
            letterSpacing: "-0.02em",
            textShadow: "0 2px 30px rgba(0,0,0,0.6)",
          }}
        >
          {hours}
          <span style={{ fontSize: 84, letterSpacing: 0 }}>ชั่วโมง</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 3.7–9.3 s. Earth falls away while the years count up. */
export const Journey: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [0, 5.6 * fps], [0, 1], {
    ...clamp,
    easing: theme.ease.inOut,
  });
  return (
    <AbsoluteFill>
      <Img
        src={staticFile("images/earth.jpg")}
        style={{
          position: "absolute",
          width: 1700,
          left: -310,
          top: 700,
          mixBlendMode: "screen",
          scale: interpolate(p, [0, 1], [1.15, 0.07], {
            output: "perceptual-scale",
          }),
          translate: `${p * -220}px ${p * -150}px`,
          rotate: `${p * 14}deg`,
        }}
      />
      <Stage environment={0.35} keyLight={[-5, 5, 6]} keyIntensity={4}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="journey" count={420} drift={p * 5} />
        <group
          position={[0.3 + p * 0.35, -0.5 + p * 0.55, 0]}
          rotation={[0.35 + p * 0.25, -0.5 + p * 0.9, 0.35]}
        >
          <Model name="voyager" size={4.9 - p * 0.5} />
        </group>
      </Stage>
      <Sequence layout="none" durationInFrames={Math.round(1.9 * fps)}>
        <Caption
          label="ยานสำรวจอวกาศ"
          figure="Voyager 1"
          figureSize={176}
          until={Math.round(1.85 * fps)}
        />
      </Sequence>
      <Sequence layout="none" from={Math.round(1.9 * fps)}>
        <Caption
          label="ออกจากโลก"
          figure="1977"
          until={Math.round(1.7 * fps)}
        />
      </Sequence>
      <Sequence layout="none" from={Math.round(3.65 * fps)}>
        <Caption
          label="ผ่านมาแล้ว"
          figure={<Counter to={49} at={4} frames={30} />}
          unit="ปี"
          until={Math.round(1.9 * fps)}
        />
      </Sequence>
    </AbsoluteFill>
  );
};

/** 9.3–11.7 s. */
export const Speed: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = frame / (2.4 * fps);
  const rush = interpolate(frame, [0, 14], [0, 1], {
    ...clamp,
    easing: theme.ease.out,
  });
  return (
    <AbsoluteFill>
      <Stage environment={0.4} keyLight={[-4, 6, 5]} keyIntensity={4.2}>
        <Camera
          position={[0, 0, 11 - p * 0.5]}
          target={[0, 0, 0]}
          fov={32 + rush * 5}
          roll={-0.35}
        />
        <Stars
          seed="speed"
          count={620}
          drift={frame * 1.5}
          stretch={1 + rush * 22}
        />
        <group
          position={[-0.1, 0.1 + Math.sin(frame * 1.9) * 0.012, 0]}
          rotation={[0.75, 0.3 + p * 0.25, 0.1]}
        >
          <Model name="voyager" size={5} />
        </group>
      </Stage>
      <Caption
        label="ความเร็ว"
        figure={<Counter to={17} at={2} frames={20} />}
        unit="กม./วินาที"
        until={Math.round(2.35 * fps)}
      />
    </AbsoluteFill>
  );
};
