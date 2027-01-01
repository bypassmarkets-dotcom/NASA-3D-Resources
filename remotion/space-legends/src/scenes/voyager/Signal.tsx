import React from "react";
import {
  AbsoluteFill,
  interpolateColors,
  random,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { theme } from "../../theme";
import { Figure, mix, Overlay, Probe, ramp, Spark } from "./shared";

// One line runs through this whole passage. It is the signal, then the silence, then the
// line in the 1981 records that holds the answer, then the 35-day calendar, then the signal
// again, and finally the rim of the record.
const LINE = 1060;
const RADIUS = 390;
const CENTER = { x: 540, y: 760 };
const FLAT = "#5D6780";
const INK = "#4A4334";

const Line: React.FC<{ t: number }> = ({ t }) => {
  const grow = ramp(t, 20.8, 21.25, theme.ease.out);
  const sheet = ramp(t, 24.05, 24.4, theme.ease.inOut);
  const unsheet = ramp(t, 27.85, 28.2, theme.ease.inOut);
  const bend = ramp(t, 32.5, 33.2, theme.ease.inOut);
  const length = mix(
    mix(1300, 430, sheet - unsheet) * grow,
    Math.PI * 2 * RADIUS,
    ramp(t, 32.5, 32.8),
  );
  const curve = (bend * Math.PI * 2) / (Math.PI * 2 * RADIUS);
  const base = mix(mix(585, LINE, grow), CENTER.y + RADIUS, bend);
  const left = mix(0, -45, sheet - unsheet);
  const lost = mix(0.62, -0.62, ramp(t, 22.36, 22.8));
  const found = mix(0.62, -0.62, ramp(t, 31.47, 31.95));
  const settle = 1 - ramp(t, 32.7, 33.6);
  let d = "";
  for (let i = 0; i <= 320; i++) {
    const u = i / 320 - 0.5;
    const s = u * length;
    const angle = curve * s;
    const power =
      t < 24
        ? Math.min(1, Math.max(0, (lost - u) * 9))
        : Math.min(1, Math.max(0, (u - found) * 9)) * settle;
    const w = u * 62 - t * 17;
    const wave =
      (Math.sin(w) * 0.5 +
        Math.sin(w * 2.7 + 1) * 0.3 +
        Math.sin(w * 6.1) * 0.2) *
      (0.45 + 0.55 * Math.sin(w * 0.21) ** 2);
    const n = wave * 125 * power * grow;
    const x =
      540 +
      left +
      (curve > 1e-6 ? Math.sin(angle) / curve : s) +
      n * Math.sin(angle);
    const y =
      base -
      (curve > 1e-6 ? (1 - Math.cos(angle)) / curve : 0) +
      n * Math.cos(angle);
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  const color = interpolateColors(
    t,
    [22.4, 22.8, 24.1, 24.3, 26.95, 27.1, 28, 28.3, 31.47, 31.6],
    [
      theme.colors.hero,
      FLAT,
      FLAT,
      INK,
      INK,
      "#C96A00",
      "#C96A00",
      FLAT,
      FLAT,
      theme.colors.hero,
    ],
  );
  const glow = 1 - Math.min(1, sheet - unsheet);
  return (
    <>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeOpacity={0.2 * glow}
        strokeWidth={24}
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={mix(6, 13, sheet - unsheet)}
        strokeLinejoin="round"
      />
    </>
  );
};

/** Ruled stand-ins for the records. They are not pictures of real NASA documents. */
const Sheet: React.FC<{
  n: number;
  out: number;
  children?: React.ReactNode;
}> = ({ n, out, children }) => (
  <div
    style={{
      position: "absolute",
      left: 240,
      top: 520,
      width: 600,
      height: 720,
      boxSizing: "border-box",
      backgroundColor: ["#E8DFC8", "#E2D8BE", "#E6DCC3", "#DED3B6"][n],
      boxShadow: "0 18px 50px rgba(0,0,0,0.45)",
      transformOrigin: "0% 100%",
      translate: `${out * -1000}px ${out * 90}px`,
      rotate: `${out * -38}deg`,
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 40,
        top: 26,
        fontSize: 96,
        fontWeight: 800,
        lineHeight: 1.1,
        color: INK,
      }}
    >
      1981
    </div>
    {new Array(12).fill(0).map((_, i) =>
      i === 8 ? null : (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 40,
            top: LINE - 520 - 6 + (i - 8) * 44,
            height: 12,
            width: 250 + random(`sheet-${n}-${i}`) * 265,
            backgroundColor: INK,
            opacity: 0.4,
          }}
        />
      ),
    )}
    {children}
  </div>
);

const Archive: React.FC<{ t: number }> = ({ t }) => {
  const enter = ramp(t, 24.05, 24.45, theme.ease.out);
  const leave = ramp(t, 27.85, 28.2, theme.ease.in);
  // The reader's eye: runs down the last sheet and stops on the line that matters
  const scan = ramp(t, 26.1, 27, theme.ease.inOut);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: enter,
        translate: `${leave * -1150}px ${(1 - enter) * 500 + leave * 60}px`,
        rotate: `${leave * -12}deg`,
      }}
    >
      {[3, 2, 1, 0].map((n) => (
        <Sheet
          key={n}
          n={n}
          out={
            n === 3
              ? 0
              : ramp(t, 24.65 + n * 0.42, 25.2 + n * 0.42, theme.ease.in)
          }
        >
          {n === 3 && scan > 0 ? (
            <div
              style={{
                position: "absolute",
                left: 24,
                width: mix(552, 462, scan),
                top: mix(160, LINE - 520 - 26, scan),
                height: 52,
                backgroundColor: theme.colors.hero,
                opacity: 0.55,
              }}
            />
          ) : null}
        </Sheet>
      ))}
    </div>
  );
};

const DAYS = { from: 28.25, to: 31.4, left: 110, right: 970 };

const Calendar: React.FC<{ t: number }> = ({ t }) => {
  const p = ramp(t, DAYS.from, DAYS.to);
  const gone = 1 - ramp(t, 31.5, 31.75);
  const x = mix(DAYS.left, DAYS.right, p);
  const label = {
    y: LINE + 96,
    fontSize: 46,
    fontWeight: 500,
    fontFamily: theme.font,
    fill: theme.colors.text,
  } as const;
  return (
    <g opacity={gone * ramp(t, 28.1, 28.3)}>
      {new Array(36).fill(0).map((_, i) => {
        const at = i / 35;
        if (at > p) return null;
        const age = ramp(p - at, 0, 0.1);
        return (
          <line
            key={i}
            x1={mix(DAYS.left, DAYS.right, at)}
            x2={mix(DAYS.left, DAYS.right, at)}
            y1={LINE - mix(52, 20, age)}
            y2={LINE + mix(52, 20, age)}
            stroke={i === 0 || i === 35 ? theme.colors.text : theme.colors.dim}
            strokeWidth={5}
          />
        );
      })}
      <Spark x={x} y={LINE} r={50} />
      <text {...label} x={84}>
        14 พ.ย.
      </text>
      <text {...label} x={996} textAnchor="end" opacity={ramp(t, 29.2, 29.5)}>
        19 ธ.ค.
      </text>
    </g>
  );
};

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
  "เยอรมัน",
];
const RINGS = 55;
const THAI = 20;
const ring = (i: number) => 380 - i * 4.15;

/** A drawn gold disc with one groove per language. */
const GoldenRecord: React.FC<{ t: number }> = ({ t }) => {
  const shown = ramp(t, 32.95, 33.5, theme.ease.out);
  const count = Math.round(ramp(t, 34.64, 36.9) * RINGS);
  const thai = ramp(t, 37.2, 37.5, theme.ease.out);
  const away = ramp(t, 38.8, 39.1, theme.ease.in);
  const turn = (t - 33) * 75;
  let groove = "";
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * Math.PI * 2;
    const r =
      mix(ring(THAI), 5, away) +
      Math.sin(a * 24 + t * 9) *
        Math.sin(a * 3 - t * 4) *
        26 *
        thai *
        (1 - away);
    groove += `${i ? "L" : "M"}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  }
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: CENTER.x - RADIUS,
          top: CENTER.y - RADIUS,
          width: RADIUS * 2,
          height: RADIUS * 2,
          borderRadius: "50%",
          opacity: shown * (1 - away),
          filter: `brightness(${mix(1, 0.4, thai)})`,
          background:
            "conic-gradient(from 20deg, #6E4A12, #F4CE78 9%, #A87422 18%, #5E3D0D 30%, #C18E35 43%, #FFE7A6 52%, #A87422 61%, #5E3D0D 74%, #B98430 88%, #6E4A12)",
        }}
      />
      <Overlay>
        <g transform={`translate(${CENTER.x} ${mix(CENTER.y, 1132, away)})`}>
          <g opacity={shown * (1 - away)} transform={`rotate(${turn})`}>
            {new Array(RINGS).fill(0).map((_, i) => {
              const fresh = count > i ? Math.max(0, 1 - (count - i) / 9) : 0;
              return (
                <circle
                  key={i}
                  r={ring(i)}
                  fill="none"
                  stroke={count > i ? "#FFF3D0" : "#2E1C04"}
                  strokeOpacity={
                    count > i ? (0.34 + fresh * 0.66) * (1 - thai * 0.8) : 0.5
                  }
                  strokeWidth={1.8 + fresh * 2.4}
                  // Small gaps make the rotation visible
                  strokeDasharray={`${240 + i * 17} ${4 + (i % 4)}`}
                />
              );
            })}
          </g>
          <circle r={144} fill="#1C1204" opacity={shown * (1 - away)} />
          {thai > 0 ? (
            <path
              d={`${groove}Z`}
              fill={away > 0.9 ? theme.colors.hero : "none"}
              stroke={theme.colors.hero}
              strokeWidth={9}
              opacity={thai}
            />
          ) : null}
        </g>
      </Overlay>
      {LANGUAGES.map((name, i) => {
        const at = 34.75 + i * 0.16;
        const p = ramp(t, at, at + 0.35, theme.ease.out);
        const angle = (i / LANGUAGES.length) * Math.PI * 2 - 1.3;
        return (
          <div
            key={name}
            style={{
              position: "absolute",
              left: CENTER.x + Math.cos(angle) * 330 - 140,
              top: CENTER.y + Math.sin(angle) * 300 - 34,
              width: 280,
              textAlign: "center",
              fontSize: 50,
              fontWeight: 800,
              lineHeight: 1.4,
              color: theme.colors.text,
              WebkitTextStroke: `12px ${theme.colors.space}`,
              paintOrder: "stroke fill",
              opacity: p * (1 - thai),
              scale: String(mix(0.7, 1, p)),
            }}
          >
            {name}
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: CENTER.x - 144,
          top: CENTER.y - 88,
          width: 288,
          textAlign: "center",
          color: theme.colors.hero,
          fontWeight: 800,
          lineHeight: 1,
          opacity: ramp(t, 34.6, 34.75) * (1 - away),
        }}
      >
        {t < 37.25 ? (
          <>
            <div style={{ fontSize: 126, fontVariantNumeric: "tabular-nums" }}>
              {count}
            </div>
            <div style={{ fontSize: 46, lineHeight: 1.3 }}>ภาษา</div>
          </>
        ) : (
          <div style={{ fontSize: 124, lineHeight: "176px" }}>ไทย</div>
        )}
      </div>
      {/* NASA's page gives the meaning in English only, so this is the gist */}
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          top: 226,
          textAlign: "center",
          color: theme.colors.text,
          fontSize: 54,
          fontWeight: 500,
          opacity: ramp(t, 37.5, 37.75) * (1 - ramp(t, 38.8, 39)),
        }}
      >
        ใจความ: เราในโลกนี้ส่งไมตรีจิตถึงท่าน
      </div>
    </>
  );
};

/** 20.8–39.1 s. */
export const Signal: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = 20.8 + useCurrentFrame() / fps;
  const light = 1 - ramp(t, 22.4, 22.8) + ramp(t, 31.47, 31.75, theme.ease.out);
  const exit = ramp(t, 32.5, 33, theme.ease.in);
  const shade = ramp(t, 24.05, 24.4) * (1 - ramp(t, 27.85, 28.2));
  const close = ramp(t, 20.8, 22.2, theme.ease.out);
  return (
    <AbsoluteFill>
      {t < 33.1 ? (
        <AbsoluteFill style={{ opacity: (1 - exit) * (1 - shade * 0.75) }}>
          <Stage
            environment={0.05 + light * 0.4}
            keyLight={[-5, 3, 6]}
            keyIntensity={0.2 + light * 4.2}
            rimIntensity={1.6 + light * 2.4}
          >
            <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
            <Stars seed="distance" count={520} drift={23 + (t - 20.8) * 0.25} />
            <Probe
              x={540}
              y={mix(680, 720, close) - exit * 260}
              size={mix(4.2, 6.4, close)}
              rotation={[1 - close * 0.25, 1.05 + t * 0.04 - close * 0.5, 0]}
            />
          </Stage>
        </AbsoluteFill>
      ) : null}
      {t > 24 && t < 28.25 ? <Archive t={t} /> : null}
      {t > 32.9 ? <GoldenRecord t={t} /> : null}
      <Overlay>
        <g opacity={1 - ramp(t, 34.4, 34.8) * 0.7 - ramp(t, 37.2, 37.4) * 0.3}>
          <Line t={t} />
        </g>
        {t > 28 && t < 31.8 ? <Calendar t={t} /> : null}
      </Overlay>
      {t > 28.1 && t < 32.7 ? (
        <Figure
          unit="วัน"
          size={250}
          color={t < 31.47 ? theme.colors.text : theme.colors.hero}
          opacity={ramp(t, 28.15, 28.3) * (1 - ramp(t, 32.4, 32.65))}
        >
          {Math.floor(ramp(t, DAYS.from, DAYS.to) * 35)}
        </Figure>
      ) : null}
    </AbsoluteFill>
  );
};
