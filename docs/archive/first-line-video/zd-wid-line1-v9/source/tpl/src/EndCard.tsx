// End card shared by both cuts: logotype, the live landing's own line, the domain.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { clamp, COL, easeOut, MONO, SERIF } from "./common";

export const EndCard: React.FC<{ f: number; square?: boolean; beat?: number }> = ({ f, square, beat = 25 }) => {
  const a = interpolate(f, [0, 8], [0, 1], { ...clamp, easing: easeOut });
  const c = interpolate(f, [beat, beat + 8], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ background: COL.wall, alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: square ? 34 : 30, letterSpacing: "0.18em", color: COL.ink, opacity: a }}>
        WRITE_IT_DOWN
      </div>
      <div
        style={{
          fontFamily: SERIF,
          fontWeight: 500,
          fontSize: square ? 80 : 104,
          textWrap: "balance",
          letterSpacing: "-0.02em",
          color: COL.ink,
          marginTop: 28,
          textAlign: "center",
          lineHeight: 1.02,
          maxWidth: square ? 900 : 1500,
          opacity: a,
          transform: `scale(${1.06 - 0.06 * a})`,
        }}
      >
        We force you to write it down.
      </div>
      <div
        style={{
          marginTop: 44,
          background: COL.ink,
          color: COL.wall,
          fontFamily: MONO,
          fontWeight: 500,
          fontSize: square ? 30 : 28,
          letterSpacing: "0.12em",
          padding: "22px 40px",
          opacity: c,
          transform: `translateY(${(1 - c) * 16}px)`,
        }}
      >
        writeitdown.app
      </div>
    </AbsoluteFill>
  );
};

