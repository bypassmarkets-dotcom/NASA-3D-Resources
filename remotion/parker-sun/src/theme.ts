import { loadFont } from "@remotion/fonts";
import { Easing, staticFile } from "remotion";

const ranges = {
  thai: "U+0E01-0E5B, U+200C-200D, U+25CC",
  latin: "U+0000-00FF, U+2013-2014, U+2018-201D, U+2026",
};
for (const subset of ["thai", "latin"] as const) {
  for (const weight of ["500", "800"]) {
    loadFont({
      family: "Kanit",
      url: staticFile(`fonts/kanit-${subset}-${weight}-normal.woff2`),
      weight,
      unicodeRange: ranges[subset],
    });
  }
}

export const theme = {
  colors: {
    space: "#04060B",
    hero: "#FFB347",
    text: "#F6F2EA",
    dim: "#B9BDC9",
    rim: "#6FA3FF",
  },
  font: "Kanit",
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.65, 0, 0.35, 1),
    // Fast start that never quite stops: camera and model drift
    drift: Easing.bezier(0.2, 0.6, 0.6, 0.92),
    in: Easing.bezier(0.7, 0, 0.84, 0),
  },
} as const;

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
