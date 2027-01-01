import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Camera, Stage } from "../components/Stage";
import { Stars } from "../components/Space";
import { Model } from "../components/Model";
import { Caption, Counter } from "../components/Overlay";
import { clamp, theme } from "../theme";

const TopShade: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "linear-gradient(rgba(4,6,11,0.75), rgba(4,6,11,0.35) 36%, transparent 48%)",
    }}
  />
);

/** 8–13 s. Lunar Module descending over an Apollo photograph of the surface. */
export const LunarModule: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 150], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Img
        src={staticFile("images/moon-terrain.jpg")}
        style={{
          position: "absolute",
          width: 2000,
          left: -460,
          top: 760,
          scale: String(1 + p * 0.12),
          translate: `${-p * 50}px ${-p * 70}px`,
          transformOrigin: "50% 20%",
          filter: "brightness(0.72) contrast(1.15)",
        }}
      />
      <Stage
        environment={0.14}
        keyLight={[8, 6, 5]}
        keyIntensity={4.2}
        rimIntensity={1.6}
      >
        <Camera position={[0, 1.2, 11]} target={[0, 0, 0]} fov={32} />
        <group
          position={[0.1, -0.35 - p * 0.7, 0]}
          rotation={[0.06, 0.35 + p * 0.75, 0.07 - p * 0.07]}
        >
          <Model name="lunar-module" size={3.1} />
        </group>
      </Stage>
      <Caption
        label="Apollo 11"
        figure="1969"
        line="มนุษย์เหยียบดวงจันทร์ครั้งแรก"
        until={148}
      />
    </AbsoluteFill>
  );
};

const Earth: React.FC<{
  size: number;
  left: number;
  top: number;
  rotate?: number;
}> = ({ size, left, top, rotate = 0 }) => (
  <Img
    src={staticFile("images/earth.jpg")}
    style={{
      position: "absolute",
      width: size,
      left,
      top,
      rotate: `${rotate}deg`,
      mixBlendMode: "screen",
    }}
  />
);

/** 13–17.5 s. */
export const Shuttle: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 135], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Earth
        size={2300}
        left={-760 - p * 90}
        top={980 - p * 60}
        rotate={20 + p * 3}
      />
      <Stage
        environment={0.3}
        keyLight={[5, 8, 7]}
        keyIntensity={3.6}
        rimLight={[-4, -6, 3]}
        rimIntensity={2.2}
      >
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="shuttle" count={220} />
        <group
          position={[-0.9 + p * 1.2, -1.35 + p * 0.5, 0]}
          rotation={[0.75 - p * 0.2, 0.55 + p * 0.25, 0.42]}
        >
          <Model name="space-shuttle" size={3.9} />
        </group>
      </Stage>
      <TopShade />
      <Caption
        label="กระสวยอวกาศ 1981–2011"
        figure={<Counter to={135} at={6} />}
        unit="ภารกิจ"
        line="ยานที่กลับมาบินซ้ำได้"
        until={133}
      />
    </AbsoluteFill>
  );
};

/** 17.5–22 s. */
export const Hubble: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 135], [0, 1], {
    ...clamp,
    easing: theme.ease.drift,
  });
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Earth
        size={1500}
        left={330 - p * 120}
        top={1130 - p * 50}
        rotate={-30}
      />
      <Stage environment={0.3} keyLight={[7, 5, 6]} keyIntensity={3.4}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="hubble" count={420} />
        <group
          position={[0.7 - p * 0.7, -1.25 + Math.sin(frame / 30) * 0.06, 0]}
          rotation={[0.35, -0.5 + p * 0.9, -0.5 + p * 0.12]}
        >
          <Model name="hubble" size={4} />
        </group>
      </Stage>
      <TopShade />
      <Caption
        label="กล้องฮับเบิล"
        figure={<Counter to={27000} at={6} />}
        unit="กม./ชม."
        figureSize={196}
        line="โคจรรอบโลกทุก 95 นาที"
        until={133}
      />
    </AbsoluteFill>
  );
};
