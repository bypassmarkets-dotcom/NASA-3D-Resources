import type { Caption } from "@remotion/captions";
import React, { useMemo } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, theme } from "../theme";

/** How long a page stays up after its last word when the next one is not due yet. */
const HOLD_MS = 400;

const toPages = (captions: Caption[]) => {
  const pages: Caption[][] = [[]];
  for (const caption of captions) {
    pages[pages.length - 1].push(caption);
    if (caption.pageBreakAfter) pages.push([]);
  }
  return pages.filter((page) => page.length > 0);
};

/**
 * Thai subtitles, one phrase at a time, with the spoken word highlighted.
 * Words are separate captions; `pageBreakAfter` ends a phrase and "\n" is a line break.
 */
export const ThaiCaptions: React.FC<{
  captions: Caption[];
  /** Distance from the bottom edge. The default clears the TikTok and Reels buttons. */
  bottom?: number;
  fontSize?: number;
}> = ({ captions, bottom = 430, fontSize = 74 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = useMemo(() => toPages(captions), [captions]);
  const ms = (frame / fps) * 1000;
  const index = pages.filter((page) => page[0].startMs <= ms).length - 1;
  if (index === -1) return null;

  const page = pages[index];
  const next = pages[index + 1]?.[0].startMs ?? Infinity;
  const end = Math.min(next, page[page.length - 1].endMs + HOLD_MS);
  if (ms >= end) return null;
  // A phrase on the very first frame is already up: that frame is the thumbnail
  const enter =
    page[0].startMs === 0
      ? 1
      : interpolate(ms, [page[0].startMs, page[0].startMs + 130], [0, 1], {
          ...clamp,
          easing: theme.ease.out,
        });

  return (
    <div
      style={{
        position: "absolute",
        left: 84,
        right: 84,
        bottom,
        textAlign: "center",
        whiteSpace: "pre-wrap",
        fontFamily: theme.font,
        fontWeight: 800,
        fontSize,
        lineHeight: 1.42,
        color: theme.colors.text,
        WebkitTextStroke: `14px ${theme.colors.space}`,
        paintOrder: "stroke fill",
        textShadow: "0 4px 24px rgba(0,0,0,0.6)",
        opacity: 0.4 + enter * 0.6,
        scale: String(0.95 + enter * 0.05),
      }}
    >
      {page.map((word) => (
        <span
          key={word.startMs}
          style={{
            color:
              ms >= word.startMs && ms < word.endMs
                ? theme.colors.hero
                : undefined,
          }}
        >
          {word.text}
        </span>
      ))}
    </div>
  );
};
