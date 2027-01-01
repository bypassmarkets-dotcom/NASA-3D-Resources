// Voice track and score for the other narrated clips. Each score follows the cuts of its scenes,
// is synthesised, and ducks under the voice. Usage: node scripts/make-audio-clips.mjs [slug ...]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { audioDir, createSynth, hz, SR, tau } from "./synth.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

// chords: [start, notes]; each lasts until the next. quiet: spans without the sparse melody.
const clips = {
  cassini: {
    length: 41.5,
    chords: [
      [0, [38, 50, 57, 65]],
      [3.35, [34, 46, 53, 62, 65]],
      [8.9, [41, 53, 57, 60]],
      [11.5, [36, 48, 55, 62, 64]],
      [15.8, [43, 50, 58, 62]],
      [20, [39, 46, 51, 58]],
      [25.45, [41, 53, 60, 65, 69]],
      [30.5, [33, 45, 52, 57]],
      [34.1, [34, 46, 53, 58]],
      [38.3, [38, 50, 57, 62, 66]],
    ],
    quiet: [
      [20, 25.4],
      [30.5, 38],
    ],
    hits: [3.35, 8.9, 11.5, 20, 25.45, 30.5],
    score: ({ bell, tick, rush, streak }) => {
      streak(0.2, 2.9, 0.2, 0.6, 0.05);
      // Water leaves the moon, then the cut opens
      rush(12.9, 3, 0.35);
      bell(16.3, 81, 0.07);
      // The fuel gauge runs down
      for (let i = 0; i < 14; i++) tick(20.3 + i * 0.16, 1500 - i * 55, 0.07);
      // One note for each of the 22 orbits
      for (let i = 0; i < 22; i++)
        bell(
          26 + (4.1 * i) / 22,
          [65, 69, 72, 77][i % 4] + 7,
          0.024,
          0.3 + (i % 3) * 0.2,
        );
      rush(30.5, 3.6, 1);
      // The last pulses, slower and softer
      for (let i = 0; i < 8; i++) bell(34.5 + i * 0.5, 86, 0.05 - i * 0.004);
    },
  },
  ingenuity: {
    length: 41.5,
    chords: [
      [0, [43, 55, 59, 62]],
      [5.45, [40, 52, 55, 59, 64]],
      [11.1, [36, 48, 55, 60]],
      [14.1, [38, 50, 57, 62]],
      [18.5, [43, 55, 59, 66]],
      [22, [36, 48, 55, 64]],
      [26.4, [40, 52, 59, 64]],
      [29.35, [38, 50, 57, 66]],
      [30.9, [40, 47, 52]],
      [33.95, [36, 48, 55, 64]],
      [37.5, [43, 55, 62, 67, 71]],
    ],
    quiet: [
      [14.1, 18.4],
      [30.9, 33.9],
    ],
    hits: [5.45, 11.1, 14.1, 18.5, 26.4, 29.35, 33.95],
    score: ({ bell, tick, rush, rotor, impact }) => {
      // Five planned hops, then a run of them
      for (let i = 0; i < 5; i++) bell(0.35 + i * 0.2, 79, 0.05);
      for (let i = 0; i < 24; i++)
        tick(2 + i * 0.07, 1400 + i * 45, 0.07, 0.2 + i / 40);
      rotor(14.2, 4.3, (p) => 4 + 42 * p * p, 0.3);
      rotor(23.9, 2.5, () => 42, 0.2);
      for (let i = 0; i < 30; i++)
        tick(26.9 + i * 0.07, 1900, 0.05, 0.2 + i / 50);
      rotor(30.9, 2, (p) => 42 * (1 - Math.max(0, p - 0.4) / 0.6) + 2, 0.24);
      impact(31.7, 0.34);
      rush(31.6, 0.7, 0.4);
      tick(31.72, 700, 0.2);
    },
  },
  "cassiopeia-a": {
    length: 35,
    chords: [
      [0, [45, 52, 57, 60]],
      [1.6, [41, 53, 57, 64]],
      [5.9, [36, 48, 55, 64]],
      [9, [38, 50, 57, 62]],
      [11.15, [45, 52, 60, 64]],
      [14.8, [41, 53, 60, 65, 69]],
      [17.85, [43, 50, 59, 62]],
      [21.85, [40, 52, 59, 64]],
      [23.75, [36, 48, 55, 60, 67]],
      [26.85, [41, 53, 57, 64]],
      [30, [36, 48, 55, 64]],
      [32.2, [45, 57, 60, 64, 69]],
    ],
    quiet: [
      [0, 2.9],
      [11.15, 17.8],
    ],
    hits: [9, 11.15, 14.8, 17.85, 26.85],
    score: ({ bell, tick, rush, impact, riser, heart }) => {
      heart(0.1);
      heart(0.9);
      riser(1.6, 1.2, 1);
      impact(1.6, 0.95);
      rush(1.5, 2, 0.9);
      for (let i = 0; i < 20; i++)
        tick(9.5 + i * 0.07, 1700 + i * 40, 0.05, i / 20);
      // The masses fill up: a short climb, then a longer one
      for (let i = 0; i < 12; i++) tick(12.95 + i * 0.11, 900 + i * 60, 0.06);
      for (let i = 0; i < 24; i++) tick(15.35 + i * 0.078, 900 + i * 70, 0.07);
      for (let i = 0; i < 3; i++) heart(20 + i * 0.84);
      bell(22, 84, 0.06);
      bell(24, 79, 0.06);
      for (let i = 0; i < 9; i++)
        bell(29 + i * 0.32, [72, 76, 79, 81][i % 4] + 5, 0.03, 0.75 - i * 0.05);
    },
  },
  webb: {
    length: 44.5,
    chords: [
      [0, [38, 45, 53, 57]],
      [3.4, [34, 46, 53, 58]],
      [6.3, [36, 48, 55, 58]],
      [9.85, [41, 48, 53, 60]],
      [12.7, [38, 50, 57, 60]],
      [15.9, [34, 46, 53, 62]],
      [18.9, [43, 50, 55, 58]],
      [20.9, [41, 53, 57, 60]],
      [24.3, [36, 48, 55, 64]],
      [26.5, [34, 46, 53, 57]],
      [29.9, [41, 53, 60, 65, 69]],
      [33, [36, 48, 55, 64]],
      [35.1, [38, 50, 57, 62]],
      [39.05, [34, 46, 58, 62, 65]],
      [42, [41, 53, 60, 65, 69]],
    ],
    quiet: [
      [0, 3.3],
      [9.85, 15.8],
      [18.9, 20.8],
      [35.1, 39],
    ],
    hits: [3.4, 9.85, 12.7, 15.9, 20.9, 29.9, 39.05],
    score: ({ bell, tick, rush, streak, impact }) => {
      // The red points blink like an alarm that nobody has answered yet
      for (let i = 0; i < 6; i++)
        bell(0.1 + i * 0.55, 81, 0.035, i % 2 ? 0.7 : 0.3);
      rush(6.3, 0.8, 0.3);
      rush(7.1, 0.8, 0.3);
      bell(7.85, 88, 0.07);
      rush(9.7, 3.2, 1.2);
      // Latches
      for (let i = 0; i < 34; i++)
        tick(13.25 + i * 0.07, 1500 + (i % 5) * 160, 0.1, 0.25 + (i % 7) / 12);
      bell(15.6, 93, 0.07);
      streak(16.2, 2.4, 0.5, 0.5, 0.05);
      for (let i = 0; i < 5; i++) bell(21.05 + i * 0.22, 65 + i * 4, 0.05);
      // The temperature falls
      for (let i = 0; i < 20; i++) tick(26.5 + i * 0.12, 2000 - i * 70, 0.05);
      // Twelve segments land, then the two wings close
      for (let i = 0; i < 12; i++)
        bell(30.3 + i * 0.1, [65, 69, 72, 77][i % 4] + 12, 0.028, 0.2 + i / 20);
      impact(32.2, 0.22);
      for (let i = 0; i < 40; i++)
        tick(35.35 + i * 0.075, 1200 + i * 30, 0.055, 0.2 + (i % 9) / 14);
      bell(38.4, 89, 0.08);
    },
  },
};

const make = (slug) => {
  const voice = path.resolve(here, `../voiceover/${slug}.mp3`);
  if (!fs.existsSync(voice)) {
    console.log(`voiceover/${slug}.mp3 is missing: skipping its audio`);
    return;
  }
  const clip = clips[slug];
  fs.mkdirSync(audioDir, { recursive: true });
  // Same levelling as the Voyager voice, with its peaks held down to leave room for the score
  execFileSync("ffmpeg", [
    "-y",
    "-v",
    "error",
    "-i",
    voice,
    "-af",
    "aformat=channel_layouts=stereo,highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=8:release=160:makeup=2,loudnorm=I=-15:TP=-1.5:LRA=7,volume=0.6dB,alimiter=limit=0.78:level=false:attack=4:release=60",
    "-ar",
    String(SR),
    "-ac",
    "2",
    path.join(audioDir, `${slug}-voice.wav`),
  ]);
  const { L, R, N, rnd, add, pad, impact, riser, write } = createSynth(
    clip.length,
  );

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
  const tick = (t, pitch, gain, pan = 0.5) =>
    add(t, 0.04, (x) => {
      const v =
        (rnd() * 0.5 + Math.sin(tau * pitch * x)) * Math.exp(-x * 180) * gain;
      return [v * (1 - pan) * 2, v * pan * 2];
    });
  const rush = (t, d, gain) => {
    let a = 0;
    let b = 0;
    add(t, d, (x) => {
      a += 0.09 * (rnd() - a);
      b += 0.09 * (rnd() - b);
      const e =
        Math.min(1, x / (d * 0.2)) * Math.min(1, (d - x) / (d * 0.35)) * gain;
      return [a * e, b * e];
    });
  };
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
  /** Chopped air; `rate` gives blade passes per second over the progress of the sound. */
  const rotor = (t, d, rate, gain) => {
    let phase = 0;
    let n = 0;
    add(t, d, (x) => {
      phase += rate(x / d) / SR;
      n += 0.16 * (rnd() - n);
      const chop = Math.max(0, Math.sin(tau * phase)) ** 3;
      const e = Math.min(1, x / 0.3) * Math.min(1, (d - x) / 0.3) * gain;
      const v = (n * 1.3 + Math.sin(tau * 84 * x) * 0.3) * chop * e;
      return [v, v];
    });
  };
  const heart = (t) => {
    for (const [d, g] of [
      [0, 0.4],
      [0.24, 0.26],
    ])
      add(t + d, 0.3, (x) => {
        const v =
          Math.sin(tau * 52 * x) *
          Math.exp(-x * 16) *
          Math.min(1, x / 0.006) *
          g;
        return [v, v];
      });
  };

  clip.chords.forEach(([t, notes], i) => {
    const d = (clip.chords[i + 1]?.[0] ?? clip.length) - t;
    pad(t, d, notes);
    const up = notes.slice(-3);
    for (let k = 0; k * 0.6 < d - 0.2; k++) {
      const when = t + k * 0.6;
      if (clip.quiet.some(([a, b]) => when >= a && when < b)) continue;
      bell(when, up[(k * 2) % 3] + 12, 0.04, k % 2 ? 0.7 : 0.3);
    }
  });
  impact(0, 0.35);
  for (const t of clip.hits) {
    impact(t, 0.45);
    riser(t, 0.7, 0.6);
  }
  clip.score({ bell, tick, rush, streak, rotor, heart, impact, riser });

  // Duck the score by 8 dB wherever a word is spoken, with soft edges
  const words = JSON.parse(
    fs.readFileSync(path.resolve(here, `../src/captions/${slug}.json`), "utf8"),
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
    gain +=
      (target - gain) * (target < gain ? 1 / (0.04 * SR) : 1 / (0.25 * SR));
    L[i] *= gain;
    R[i] *= gain;
  }
  write(`${slug}-score`, -27.7);
};

const asked = process.argv.slice(2);
for (const slug of asked.length ? asked : Object.keys(clips)) make(slug);
