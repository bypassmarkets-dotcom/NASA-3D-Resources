// Original score and sound effects, synthesised from scratch: no samples, no licence to clear.
// Score for the second edit. 120 BPM, and every accent sits on an action in the picture.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const out = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/audio",
);
fs.mkdirSync(out, { recursive: true });
const SR = 48000;
const N = SR * 26;
const L = new Float64Array(N);
const R = new Float64Array(N);
let seed = 11;
const rnd = () =>
  (((seed = (seed * 16807) % 2147483647) - 1) / 2147483646) * 2 - 1;
const add = (t, len, fn) => {
  const s = Math.floor(t * SR);
  for (let i = 0; i < len * SR; i++) {
    const k = s + i;
    if (k < 0 || k >= N) continue;
    const [l, r] = fn(i / SR);
    L[k] += l;
    R[k] += r;
  }
};
const tau = Math.PI * 2;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// Pads: one chord per story beat
const chords = [
  [0, 3, [33, 45, 52]],
  [3, 4, [33, 45, 57, 60, 64]],
  [7, 3, [29, 41, 57, 60, 65]],
  [10, 3.4, [38, 50, 57, 62, 65]],
  [13.4, 4.1, [41, 53, 60, 64, 69]],
  [17.5, 3, [36, 48, 55, 60, 64]],
  [20.5, 5.5, [33, 45, 57, 60, 64]],
];
for (const [t, d, notes] of chords) {
  notes.forEach((m, n) => {
    const f = hz(m);
    add(t, d + 0.6, (x) => {
      const env = Math.min(1, x / 0.5) * Math.min(1, (d + 0.6 - x) / 0.6);
      const bright = 0.25 + 0.2 * Math.sin(x * 0.9 + n);
      const v = (det) => {
        const p = tau * f * det * x;
        return (
          Math.sin(p) +
          bright * Math.sin(2 * p) +
          bright * 0.5 * Math.sin(3 * p)
        );
      };
      const g = (0.05 * env) / (1 + n * 0.12);
      return [v(0.9975) * g, v(1.0025) * g];
    });
  });
}
// Arpeggio on eighth notes once the story is moving
for (const [t, d, notes] of chords.slice(1)) {
  const up = notes.slice(-3);
  for (let i = 0; i < d / 0.25; i++) {
    const f = hz(up[i % 3] + 12 + (i % 6 > 2 ? 12 : 0));
    const pan = i % 2 ? 0.7 : 0.3;
    for (const [delay, gain] of [
      [0, 0.05],
      [0.375, 0.02],
    ]) {
      add(t + i * 0.25 + delay, 0.5, (x) => {
        const v = Math.sin(
          tau * f * x + 1.2 * Math.sin(tau * f * 2 * x) * Math.exp(-x * 14),
        );
        const e = Math.exp(-x * 8) * Math.min(1, x / 0.004) * gain;
        return [v * e * (1 - pan) * 2, v * e * pan * 2];
      });
    }
  }
}
// Pulse: starts with the fall, stops at the shield's rim, returns for the passes
const beats = [
  [3, 13],
  [17.5, 23],
];
for (const [from, to] of beats) {
  for (let t = from; t < to; t += 0.5) {
    add(t, 0.35, (x) => {
      const v =
        Math.sin(tau * (48 * x + 3 * (1 - Math.exp(-x * 30)))) *
        Math.exp(-x * 9) *
        0.3;
      return [v, v];
    });
    add(t + 0.25, 0.05, (x) => {
      const v = rnd() * Math.exp(-x * 90) * 0.045;
      return [v, v * 0.7];
    });
  }
}
const impact = (t, g) => {
  add(t, 1.8, (x) => {
    const v =
      Math.sin(tau * (38 * x + (70 / 18) * (1 - Math.exp(-x * 18)))) *
        Math.exp(-x * 2.6) *
        g +
      rnd() * Math.exp(-x * 16) * g * 0.35;
    return [v, v];
  });
};
const riser = (t, d, g) => {
  let a = 0;
  let b = 0;
  add(t - d, d, (x) => {
    const p = x / d;
    const c = 0.02 + 0.35 * p * p;
    a += c * (rnd() - a);
    b += c * (rnd() - b);
    return [a * p * p * g, b * p * p * g];
  });
};
impact(0, 0.45);
impact(1.4, 0.55); // the word that changes the sentence
riser(3, 0.6, 0.7);
impact(3, 0.45);
riser(5.45, 1.6, 1);
impact(5.45, 0.6); // 6.2 million km
impact(8.4, 0.4); // on board
impact(10, 0.55);
riser(13, 1.2, 0.8);
impact(17.5, 0.4);
riser(20.9, 0.6, 0.8);
impact(20.9, 0.55);
impact(23.1, 0.4); // the question

// The probe passes from left to right, with the pitch falling as it goes
add(7, 1.5, (x) => {
  const at = (x - 0.48) / 0.16;
  const near = 1 / (1 + at * at);
  const pan = 0.5 + Math.atan(at) / Math.PI;
  const f = 150 - 70 * pan;
  const v = (rnd() * 0.5 + Math.sin(tau * f * x) * 0.5) * near * 0.7;
  return [v * (1 - pan), v * pan];
});
// The sun's roar. Around the shield it slides to the sunlit side and is cut off in the shadow.
const roar = (start, length, level) => {
  let l = 0;
  let r = 0;
  add(start, length, (x) => {
    l += 0.018 * (rnd() - l);
    r += 0.018 * (rnd() - r);
    const [a, b] = level(x);
    return [l * a, r * b];
  });
};
roar(0, 7, (x) => {
  const e = Math.min(1, x / 0.15) * (1 + x / 7) * 1.7;
  return [e, e];
});
roar(10, 6, (x) => {
  const edge = Math.min(1, Math.max(0, (x - 1.7) / 1.4));
  const shade = Math.min(1, Math.max(0, (x - 4.7) / 1.1));
  const e = Math.min(1, x / 0.1) * 2.6 * (1 - shade);
  return [e, e * (1 - 0.85 * edge)];
});

const pcm = Buffer.alloc(44 + N * 4);
pcm.write("RIFF", 0);
pcm.writeUInt32LE(36 + N * 4, 4);
pcm.write("WAVEfmt ", 8);
pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20);
pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24);
pcm.writeUInt32LE(SR * 4, 28);
pcm.writeUInt16LE(4, 32);
pcm.writeUInt16LE(16, 34);
pcm.write("data", 36);
pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, (N - i) / (SR * 1.2));
  // Soft clipping keeps the impacts dense without hard distortion
  pcm.writeInt16LE(
    Math.round(Math.tanh(L[i] * 1.3) * fade * 30000),
    44 + i * 4,
  );
  pcm.writeInt16LE(
    Math.round(Math.tanh(R[i] * 1.3) * fade * 30000),
    46 + i * 4,
  );
}
const raw = path.join(out, "raw-cut2.wav");
const final = path.join(out, "score-cut2.wav");
fs.writeFileSync(raw, pcm);
// Gain to about -14 LUFS with a true-peak ceiling
execFileSync("ffmpeg", [
  "-y",
  "-v",
  "error",
  "-i",
  raw,
  "-af",
  "loudnorm=I=-14:TP=-1.5:LRA=11",
  "-ar",
  "48000",
  final,
]);
fs.rmSync(raw);
console.log("audio/score-cut2.wav");
