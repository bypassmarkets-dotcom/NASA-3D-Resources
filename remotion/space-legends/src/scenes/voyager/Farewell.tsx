import React from "react";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Model } from "../../components/Model";
import { Caption, Reveal } from "../../components/Overlay";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { clamp, theme } from "../../theme";

/** 39.1–44.5 s. The probe shrinks to a point while the question hangs. */
export const Farewell: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [0, 5.4 * fps], [0, 1], {
    ...clamp,
    easing: theme.ease.inOut,
  });
  return (
    <AbsoluteFill>
      <Stage environment={0.4} keyLight={[-5, 4, 6]} keyIntensity={4.4}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="farewell" count={900} drift={p * 1.2} />
        <group
          position={[p * 0.5, 0.35 + p * 0.9, 0]}
          rotation={[0.3 + p * 0.3, 0.9 + p * 0.9, 0.3]}
          scale={Math.exp(-p * 2.5)}
        >
          <Model name="voyager" size={5.6} />
        </group>
      </Stage>
      <Sequence layout="none" from={Math.round(1.6 * fps)}>
        <Caption
          label="พิมพ์ไว้ในคอมเมนต์"
          figure="1 ประโยค"
          figureSize={200}
          line="ถึงจักรวาล"
          until={1000}
        />
      </Sequence>
      <Reveal
        at={Math.round(3.3 * fps)}
        style={{ position: "absolute", left: 84, right: 84, bottom: 330 }}
      >
        <div
          style={{
            fontSize: 40,
            fontWeight: 500,
            lineHeight: 1.45,
            textAlign: "center",
            color: theme.colors.text,
          }}
        >
          โมเดล 3D และภาพโลก: NASA
          <br />
          <span style={{ color: theme.colors.dim }}>
            NASA ไม่ได้จัดทำหรือรับรองคลิปนี้
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
