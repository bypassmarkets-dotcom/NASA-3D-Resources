// Turns the high-bitrate render into an upload file: limited-range BT.709, capped bitrate, fast start.
import { execFileSync } from "node:child_process";

const name = process.argv[2] ?? "parker-sun";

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
    "-shortest",
    "-movflags",
    "+faststart",
    `out/${name}-upload.mp4`,
  ],
  { stdio: "inherit" },
);
console.log(`out/${name}-upload.mp4`);
