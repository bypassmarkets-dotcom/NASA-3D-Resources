import React from "react";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Caption, Counter, Reveal } from "../../components/Overlay";
import { clamp, theme } from "../../theme";

// All of these are on NASA's list of the 55 greetings
const LANGUAGES = [
  "อังกฤษ",
  "จีนกลาง",
  "ฮินดี",
  "สเปน",
  "อาหรับ",
  "ฝรั่งเศส",
  "รัสเซีย",
  "ญี่ปุ่น",
  "เกาหลี",
  "เวียดนาม",
  "พม่า",
  "อินโดนีเซีย",
  "เยอรมัน",
  "ละติน",
];

/** A drawn gold disc. The light stays put while the grooves and the label turn. */
const Disc: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 26], [0, 1], {
    ...clamp,
    easing: theme.ease.out,
  });
  return (
    <div
      style={{
        position: "absolute",
        left: 190,
        top: 570,
        width: 700,
        height: 700,
        borderRadius: "50%",
        scale: String(0.6 + enter * 0.4 + frame * 0.0003),
        opacity: Math.min(1, enter * 1.6),
        boxShadow: "0 0 160px rgba(255,179,71,0.28)",
        background:
          "conic-gradient(from 20deg, #6E4A12, #F4CE78 9%, #A87422 18%, #5E3D0D 30%, #C18E35 43%, #FFE7A6 52%, #A87422 61%, #5E3D0D 74%, #B98430 88%, #6E4A12)",
      }}
    >
      <svg
        viewBox="-410 -410 820 820"
        style={{
          position: "absolute",
          inset: 0,
          rotate: `${frame * 3.4}deg`,
        }}
      >
        {new Array(58).fill(0).map((_, i) => (
          <circle
            key={i}
            r={150 + i * 4.3}
            fill="none"
            stroke="#2E1C04"
            strokeOpacity={i % 11 === 10 ? 0.75 : 0.26}
            strokeWidth={i % 11 === 10 ? 3 : 1.6}
            // Small gaps make the rotation visible
            strokeDasharray={`${260 + i * 17} ${3 + (i % 4)}`}
          />
        ))}
        <circle r={128} fill="#3A2507" />
        <circle r={128} fill="none" stroke="#F4CE78" strokeWidth={3} />
        <circle
          r={96}
          fill="none"
          stroke="#F4CE78"
          strokeOpacity={0.5}
          strokeWidth={2}
        />
        {new Array(12).fill(0).map((_, i) => (
          <line
            key={i}
            x1={0}
            y1={-104}
            x2={0}
            y2={-120}
            stroke="#F4CE78"
            strokeWidth={3}
            transform={`rotate(${i * 30})`}
          />
        ))}
        <circle r={16} fill={theme.colors.space} />
      </svg>
    </div>
  );
};

const Languages: React.FC<{ until: number }> = ({ until }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {LANGUAGES.map((name, i) => {
        const at = 2 + i * 3;
        const p = interpolate(frame, [at, at + 14], [0, 1], {
          ...clamp,
          easing: theme.ease.out,
        });
        const out = interpolate(frame, [until - 6, until + 6], [1, 0], clamp);
        const angle =
          (i / LANGUAGES.length) * Math.PI * 2 - 1.2 + frame * 0.004;
        return (
          <div
            key={name}
            style={{
              position: "absolute",
              left: 540 + Math.cos(angle) * 375 * (0.3 + p * 0.7) - 140,
              top: 920 + Math.sin(angle) * 300 * (0.3 + p * 0.7) - 34,
              width: 280,
              textAlign: "center",
              fontSize: 46,
              fontWeight: 800,
              lineHeight: 1.48,
              color: theme.colors.text,
              WebkitTextStroke: `12px ${theme.colors.space}`,
              paintOrder: "stroke fill",
              opacity: p * out,
            }}
          >
            {name}
          </div>
        );
      })}
    </>
  );
};

/** 32.7–39.1 s. */
export const GoldenRecord: React.FC = () => {
  const { fps } = useVideoConfig();
  const count = Math.round(1.8 * fps);
  const thai = Math.round(4.4 * fps);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 47%, #2A1B08 0%, ${theme.colors.space} 62%)`,
      }}
    >
      <Disc />
      <Sequence layout="none" durationInFrames={count}>
        <Caption
          label="ติดไปกับยาน"
          figure="Golden Record"
          figureSize={128}
          until={count - 2}
        />
      </Sequence>
      <Sequence layout="none" from={count} durationInFrames={thai - count + 8}>
        <Languages until={thai - count} />
      </Sequence>
      <Sequence layout="none" from={count} durationInFrames={thai - count}>
        <Caption
          label="คำทักทายจากโลก"
          figure={<Counter to={55} at={2} frames={44} />}
          unit="ภาษา"
          until={thai - count - 2}
        />
      </Sequence>
      <Sequence layout="none" from={thai}>
        <div style={{ position: "absolute", left: 84, right: 84, top: 236 }}>
          <Reveal>
            <div
              style={{
                fontSize: 190,
                fontWeight: 800,
                lineHeight: 1.3,
                color: theme.colors.hero,
              }}
            >
              ภาษาไทย
            </div>
          </Reveal>
          <Reveal at={10}>
            {/* NASA's page gives the meaning in English only, so this is the gist */}
            <div
              style={{
                fontSize: 48,
                fontWeight: 500,
                color: theme.colors.text,
              }}
            >
              ใจความ: เราในโลกนี้ส่งไมตรีจิตถึงท่าน
            </div>
          </Reveal>
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};
