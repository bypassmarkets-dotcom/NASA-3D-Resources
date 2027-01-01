import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Stars } from "../components/Space";
import { Camera, Stage } from "../components/Stage";
import { Sun } from "../components/Sun";
import { Orbits, TURNS } from "../scenes/Shield";
import { theme } from "../theme";
import { move, Words } from "./kit";

/** 17.5–26 s. The thirty passes, then the same sun opens into the question they are for. */
export const Question: React.FC = () => {
  const frame = useCurrentFrame();
  const turns = move(frame, [2, 62], [0, TURNS]);
  const grow = move(frame, [84, 104], [0, 1]);
  const p = move(frame, [104, 255], [0, 1], theme.ease.drift);
  const passes = 1 - move(frame, [82, 90], [0, 1]);
  const ask = move(frame, [168, 178], [0, 1], theme.ease.out);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage>
        <Camera position={[0, 0, 15]} target={[0, 0, 0]} fov={36} />
        <group scale={1 + grow * 5}>
          <group
            rotation={[-0.75, 0.12, 0.1]}
            position={[-1, 0.2, 0]}
            scale={0.7}
          >
            {passes > 0 ? <Orbits turns={turns} /> : null}
          </group>
        </group>
        <group position={[0, 0, 0]}>
          <Stars count={passes > 0 ? 240 : 0} seed="passes" />
        </group>
        <Sun
          radius={0.66 + grow * 2.5 + p * 0.12}
          time={22 + frame / 30}
          position={[-1 + grow, 0.2 - grow * 1.7, 0]}
        />
      </Stage>
      <AbsoluteFill
        style={{
          opacity: passes,
          background: `linear-gradient(${theme.colors.space} 0%, ${theme.colors.space} 24%, transparent 32%)`,
        }}
      />
      <Words y={236} size={96} opacity={passes}>
        เฉียดมาแล้ว{" "}
        <span
          style={{
            color: theme.colors.hero,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {Math.max(1, Math.floor(turns))}
        </span>{" "}
        รอบ
      </Words>
      <Words
        y={384}
        size={56}
        opacity={passes * move(frame, [40, 48], [0, 1], theme.ease.out)}
      >
        รอบล่าสุด ต้นธันวาคม 2026
      </Words>

      <Words
        align="center"
        y={1010}
        size={74}
        opacity={move(frame, [104, 112], [0, 1], theme.ease.out)}
      >
        ผิว ราว 5,500 °C
      </Words>
      <Words
        align="center"
        y={430}
        size={74}
        color={theme.colors.hero}
        opacity={move(frame, [130, 138], [0, 1], theme.ease.out)}
      >
        บรรยากาศ กว่า 1 ล้าน °C
      </Words>
      <Words align="center" y={270} size={92} opacity={ask}>
        ทำไมข้างนอกร้อนกว่า?
      </Words>
      <AbsoluteFill
        style={{
          opacity: ask,
          background:
            "linear-gradient(transparent 64%, rgba(4,6,11,0.88) 76%, #04060B 100%)",
        }}
      />
      <Words y={1420} size={38} align="center" opacity={ask}>
        โมเดล 3D: NASA ภาพดวงอาทิตย์จำลองขึ้น
        <br />
        <span style={{ color: theme.colors.dim }}>
          NASA ไม่ได้จัดทำหรือรับรองคลิปนี้
        </span>
      </Words>
    </AbsoluteFill>
  );
};
