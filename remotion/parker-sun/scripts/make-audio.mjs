// Original score and sound effects, synthesised from scratch: no samples, no licence to clear.
// 120 BPM, so every cut in the edit lands on a beat.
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
const N = SR * 30;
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
  [3, 5, [33, 45, 57, 60, 64]],
  [8, 5, [29, 41, 57, 60, 65]],
  [13, 4.5, [38, 50, 57, 62, 65]],
  [17.5, 4.5, [41, 53, 60, 64, 69]],
  [22, 4.5, [36, 48, 55, 60, 64]],
  [26.5, 3.5, [33, 45, 57, 60, 64]],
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
// Pulse
for (let b = 6; b < 53; b++) {
  // Behind the heat shield the pulse drops out
  if (b >= 35 && b < 44) continue;
  add(b * 0.5, 0.35, (x) => {
    const v =
      Math.sin(tau * (48 * x + (9 * (1 - Math.exp(-x * 30))) / 3)) *
      Math.exp(-x * 9) *
      0.3;
    return [v, v];
  });
  add(b * 0.5 + 0.25, 0.05, (x) => {
    const v = rnd() * Math.exp(-x * 90) * 0.045;
    return [v, v * 0.7];
  });
}
// Impacts on the cuts, each with a riser leading in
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
for (const t of [1.5, 3, 8, 13, 17.5, 22, 26.5]) {
  impact(t, t === 1.5 ? 0.4 : 0.6);
  riser(t, t === 1.5 ? 0.5 : 0.9, 0.9);
}
// Roar of the sun under the opening and in front of the shield; silence behind it
for (const [start, length, gain] of [
  [0, 8, 3],
  [13, 4.5, 2.4],
]) {
  let lp = 0;
  let rp = 0;
  add(start, length, (x) => {
    lp += 0.018 * (rnd() - lp);
    rp += 0.018 * (rnd() - rp);
    const e =
      Math.min(1, x / 0.15) *
      Math.min(1, (length - x) / (start ? 0.06 : 4)) *
      gain;
    return [lp * e, rp * e];
  });
}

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
const raw = path.join(out, "raw.wav");
const final = path.join(out, "score.wav");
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
console.log("audio/score.wav");
