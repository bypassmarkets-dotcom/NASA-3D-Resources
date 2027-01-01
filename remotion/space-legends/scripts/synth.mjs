// Small offline synthesiser shared by the scores: no samples, no licence to clear.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const audioDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/audio",
);
export const SR = 48000;
export const tau = Math.PI * 2;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);

export const createSynth = (seconds) => {
  const N = Math.round(SR * seconds);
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
  const pad = (t, d, notes) => {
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
  };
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
  /** Writes public/audio/<name>.wav at about `lufs`, with a true-peak ceiling. */
  const write = (name, lufs) => {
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
    fs.mkdirSync(audioDir, { recursive: true });
    const raw = path.join(audioDir, `${name}-raw.wav`);
    const final = path.join(audioDir, `${name}.wav`);
    fs.writeFileSync(raw, pcm);
    execFileSync("ffmpeg", [
      "-y",
      "-v",
      "error",
      "-i",
      raw,
      "-af",
      `loudnorm=I=${lufs}:TP=-1.5:LRA=11`,
      "-ar",
      "48000",
      final,
    ]);
    fs.rmSync(raw);
    console.log(`audio/${name}.wav`);
  };
  return { L, R, N, rnd, add, pad, impact, riser, write };
};
