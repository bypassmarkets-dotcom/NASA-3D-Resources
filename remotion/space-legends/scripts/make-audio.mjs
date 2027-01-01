// Original score and sound effects, synthesised from scratch: no samples, no licence to clear.
// 120 BPM, so every cut in the edit lands on a beat.
import { createSynth, hz, tau } from "./synth.mjs";

const { rnd, add, pad, impact, riser, write } = createSynth(30);

// Pads: one chord per story beat
const chords = [
  [0, 3, [38, 50, 57]],
  [3, 5, [38, 50, 57, 62, 65]],
  [8, 5, [34, 46, 58, 62, 65]],
  [13, 4.5, [41, 53, 57, 60, 65]],
  [17.5, 4.5, [36, 48, 55, 60, 64]],
  [22, 4.5, [34, 46, 58, 62, 65]],
  [26.5, 3.5, [38, 50, 57, 62, 66]],
];
for (const [t, d, notes] of chords) pad(t, d, notes);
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
impact(0, 0.45);
for (const t of [1.5, 3, 8, 13, 17.5, 22, 26.5]) {
  impact(t, t === 1.5 ? 0.4 : 0.6);
  riser(t, t === 1.5 ? 0.5 : 0.9, 0.9);
}
// Rocket rumble under the launch
let lp = 0;
let rp = 0;
add(0, 8, (x) => {
  lp += 0.018 * (rnd() - lp);
  rp += 0.018 * (rnd() - rp);
  const e = Math.min(1, x / 0.15) * (x < 3 ? 1 : Math.max(0, (8 - x) / 5)) * 3;
  return [lp * e, rp * e];
});

write("score", -14);
