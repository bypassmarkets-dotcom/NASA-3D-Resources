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
  [0, 3.7, [38, 50, 57, 64]],
  [3.7, 5.6, [34, 46, 53, 62, 65]],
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
// Radio ping as the message leaves, as light reaches the probe, and when data returns
for (const t of [0.05, 18.2, 20.4, 31.45, 31.75, 32.05]) bell(t, 93, 0.07);
// Counter ticks: hours in the hook, days of silence
const ticks = (from, to, count) => {
  for (let i = 0; i < count; i++) {
    const t = from + (to - from) * (i / count) ** 1.6;
    add(t, 0.03, (x) => {
      const v =
        (rnd() * 0.5 + Math.sin(tau * 2100 * x)) * Math.exp(-x * 220) * 0.07;
      return [v, v];
    });
  }
};
ticks(0.1, 2.9, 24);
ticks(28.3, 30.6, 35);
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
// Paper, one sheet at a time
for (let i = 0; i < 5; i++) {
  let lp = 0;
  add(24.1 + i * 0.233, 0.22, (x) => {
    lp += 0.45 * (rnd() - lp);
    const v = lp * Math.sin((Math.PI * x) / 0.22) ** 2 * 0.2;
    return [v * (i % 2 ? 0.6 : 1), v * (i % 2 ? 1 : 0.6)];
  });
}
impact(0, 0.35);
for (const [t, g] of [
  [3.7, 0.5],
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
