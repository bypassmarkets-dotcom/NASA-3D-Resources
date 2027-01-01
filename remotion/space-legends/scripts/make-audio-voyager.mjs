// Voice track and score for the Voyager clip. The score is synthesised and ducks under the voice.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { audioDir, createSynth, hz, SR, tau } from "./synth.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const voice = path.resolve(here, "../voiceover/voyager.mp3");
if (!fs.existsSync(voice)) {
  console.log("voiceover/voyager.mp3 is missing: skipping the Voyager audio");
  process.exit(0);
}
fs.mkdirSync(audioDir, { recursive: true });
// Even out the reading and bring it to a social-media level without clipping
execFileSync("ffmpeg", [
  "-y",
  "-v",
  "error",
  "-i",
  voice,
  "-af",
  "aformat=channel_layouts=stereo,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=8:release=160:makeup=2,loudnorm=I=-15:TP=-1.5:LRA=7",
  "-ar",
  String(SR),
  "-ac",
  "2",
  path.join(audioDir, "voyager-voice.wav"),
]);
console.log("audio/voyager-voice.wav");

const LENGTH = 44.5;
const { L, R, N, rnd, add, pad, impact, riser, write } = createSynth(LENGTH);

const chords = [
  [0, 3.77, [38, 50, 57, 64]],
  [3.77, 5.53, [34, 46, 53, 62, 65]],
  [9.3, 2.4, [41, 53, 57, 60]],
  [11.7, 4.6, [38, 50, 57, 62, 65]],
  [16.3, 4.5, [34, 46, 58, 62, 69]],
  [24.1, 3.9, [33, 45, 52]],
  [28, 3.45, [34, 46, 53]],
  [31.45, 1.4, [41, 53, 60, 65, 69]],
  [32.85, 3.15, [41, 53, 57, 60, 65]],
  [36, 3.1, [36, 48, 55, 60, 64]],
  [39.1, 2.9, [34, 46, 58, 62, 65]],
  [42, 2.5, [38, 50, 57, 62, 66]],
];
for (const [t, d, notes] of chords) pad(t, d, notes);

const bell = (t, m, gain, pan = 0.5) => {
  for (const [delay, g] of [
    [0, 1],
    [0.42, 0.4],
    [0.84, 0.16],
  ]) {
    add(t + delay, 1.4, (x) => {
      const f = hz(m);
      const v =
        Math.sin(
          tau * f * x + 1.1 * Math.sin(tau * f * 2 * x) * Math.exp(-x * 9),
        ) *
        Math.exp(-x * 4) *
        Math.min(1, x / 0.004) *
        gain *
        g;
      return [v * (1 - pan) * 2, v * pan * 2];
    });
  }
};
// Sparse notes while the story travels; nothing during the blackout (22.4–28 s)
for (const [t, d, notes] of chords) {
  if (t > 22 && t < 31) continue;
  const up = notes.slice(-3);
  for (let i = 0; i * 0.6 < d - 0.2; i++) {
    bell(t + i * 0.6, up[(i * 2) % 3] + 12, 0.045, i % 2 ? 0.7 : 0.3);
  }
}
// The signal: a falling-pitch streak that crosses the stereo field with the light on screen
const streak = (t, d, from, to, gain) => {
  let n = 0;
  add(t, d, (x) => {
    const p = x / d;
    n += 0.25 * (rnd() - n);
    const v =
      (Math.sin(tau * (1500 * x - (420 / d) * x * x)) * 0.35 + n * 0.5) *
      Math.sin(Math.PI * p) ** 0.7 *
      gain;
    const pan = from + (to - from) * p;
    return [v * (1 - pan) * 2, v * pan * 2];
  });
};
streak(0.4, 1.25, 0.72, 0.35, 0.05);
streak(1.65, 1.25, 0.35, 0.25, 0.05);
streak(18.45, 2.1, 0.5, 0.5, 0.045);
// Ping when the message lands, when the answer arrives, and when light reaches the probe
for (const [t, m] of [
  [1.65, 93],
  [2.9, 98],
  [20.5, 93],
  [31.47, 93],
  [31.77, 98],
]) {
  bell(t, m, 0.08);
}
const tick = (t, pitch, gain, pan = 0.5) =>
  add(t, 0.04, (x) => {
    const v =
      (rnd() * 0.5 + Math.sin(tau * pitch * x)) * Math.exp(-x * 180) * gain;
    return [v * (1 - pan) * 2, v * pan * 2];
  });
// Ruler marks as they pass the middle of the frame (same curve as the ride in Distance.tsx)
const ride = (t) => {
  const p = Math.min(1, Math.max(0, (t - 11.9) / 6));
  return p * p * (3 - 2 * p);
};
for (let t = 11.9, n = 1; t < 17.9; t += 0.002) {
  if (ride(t) * 26 >= n) tick(t, n++ % 5 === 0 ? 1500 : 2200, 0.05);
}
// One tick per day, left to right along the calendar
for (let i = 0; i <= 35; i++) {
  tick(28.25 + (3.15 * i) / 35, 2100, 0.07, 0.2 + (0.6 * i) / 35);
}
// One soft note per four grooves as the languages light up
for (let i = 0; i < 14; i++) {
  bell(34.64 + (2.26 * i) / 14, [65, 69, 72, 77][i % 4] + 12, 0.022, 0.5);
}
// Engine-less rush for the speed shot, then the static that swallows the data
let a = 0;
let b = 0;
add(9.2, 2.7, (x) => {
  a += 0.09 * (rnd() - a);
  b += 0.09 * (rnd() - b);
  const e = Math.min(1, x / 0.4) * Math.min(1, (2.7 - x) / 0.8) * 0.8;
  return [a * e, b * e];
});
add(21.9, 0.5, (x) => {
  const e = (x / 0.5) ** 2 * 0.16;
  return [rnd() * e, rnd() * e];
});
add(22.4, 5.6, (x) => {
  const v =
    Math.sin(tau * 55 * x) *
    0.05 *
    Math.min(1, x / 0.8) *
    Math.min(1, (5.6 - x) / 0.5);
  return [v + rnd() * 0.006, v + rnd() * 0.006];
});
// Paper: the stack lands, three sheets are pulled away, the last one goes
for (const t of [24.05, 24.75, 25.17, 25.59, 27.85]) {
  let lp = 0;
  add(t, 0.32, (x) => {
    lp += 0.45 * (rnd() - lp);
    const v = lp * Math.sin((Math.PI * x) / 0.32) ** 2 * 0.22;
    return [v * 1.15, v * 0.75];
  });
}
// The pen stops on the line that matters
bell(27, 81, 0.05);
impact(0, 0.35);
for (const [t, g] of [
  [3.77, 0.5],
  [9.3, 0.5],
  [11.7, 0.5],
  [22.4, 0.45],
  [31.45, 0.65],
  [32.85, 0.35],
  [39.1, 0.4],
]) {
  impact(t, g);
  if (t !== 22.4 && t !== 32.85) riser(t, 0.8, 0.7);
}

// Duck the score by 8 dB wherever a word is spoken, with soft edges
const words = JSON.parse(
  fs.readFileSync(path.resolve(here, "../src/captions/voyager.json"), "utf8"),
);
const spoken = new Uint8Array(N);
for (const { startMs, endMs } of words) {
  spoken.fill(
    1,
    Math.max(0, Math.round((startMs / 1000 - 0.08) * SR)),
    Math.round((endMs / 1000 + 0.12) * SR),
  );
}
let gain = 1;
for (let i = 0; i < N; i++) {
  const target = spoken[i] ? 0.4 : 1;
  gain += (target - gain) * (target < gain ? 1 / (0.04 * SR) : 1 / (0.25 * SR));
  L[i] *= gain;
  R[i] *= gain;
}
write("voyager-score", -27);
