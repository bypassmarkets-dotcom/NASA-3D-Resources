// Turns the high-bitrate render into an upload file: limited-range BT.709, capped bitrate, fast start.
// Usage: node scripts/deliver.mjs <name> <seconds>
import { execFileSync } from "node:child_process";

const [name, seconds] = process.argv.slice(2);
if (!name || !seconds) throw new Error("Usage: deliver.mjs <name> <seconds>");

execFileSync(
  "ffmpeg",
  [
    "-y",
    "-v",
    "error",
    "-i",
    `out/${name}.mp4`,
    "-vf",
    "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    "19",
    "-maxrate",
    "14M",
    "-bufsize",
    "28M",
    "-color_range",
    "tv",
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-c:a",
    "aac",
    "-b:a",
    "256k",
    "-t",
    seconds,
    "-movflags",
    "+faststart",
    `out/${name}-upload.mp4`,
  ],
  { stdio: "inherit" },
);
console.log(`out/${name}-upload.mp4`);
