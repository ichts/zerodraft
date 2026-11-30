import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Page, retime } from "./common";
import { b } from "./Full";
import { CLK, M } from "./marks";

export type Theme = "P" | "K";
export const CUTS = {
  full: [0, b(4), b(8), b(12), b(20), b(24), b(44), b(60), 1690],
  feed: [0, b(4), b(8), b(12), b(16), b(20), b(28), 900],
};
const palette = { P: { bg: "#281650", fg: "#F5FFDB", accent: "#D8FF78" }, K: { bg: "#161616", fg: "#f1f0eb", accent: "#f1f0eb" } };
const font = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const line = ["Always want to write something,", "but you just can't?", "We force you to write it down."];

const Brand: React.FC<{ theme: Theme; square: boolean; shot: number }> = ({ theme, square, shot }) => {
  const colors = palette[theme];
  const ending = shot === 8 || shot === 7 && square;
  return <AbsoluteFill style={{ background: colors.bg, color: colors.fg, padding: square ? "72px 84px" : "95px 130px", display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: font, fontWeight: 800, letterSpacing: "-0.055em" }}>
    <div style={{ fontSize: square ? 78 : 112, lineHeight: 1.06, maxWidth: square ? 920 : 1660 }}>{line[ending ? 2 : shot === 3 ? 1 : shot === 5 ? 2 : 0]}</div>
    {ending && <div style={{ fontSize: square ? 37 : 47, fontWeight: 700, letterSpacing: "-0.02em", marginTop: square ? 68 : 76, color: colors.accent }}>Give it 60 seconds · writeitdown.app</div>}
  </AbsoluteFill>;
};

const Product: React.FC<{ f: number; shot: number; square: boolean; start: number; end: number }> = ({ f, shot, square, start, end }) => {
  const local = f - start;
  const duration = end - start;
  let n: number;
  if (shot === 2) n = retime(local, [[0, 103], [duration - 1, 218]]);
  else if (shot === 4) n = retime(local, [[0, 220], [duration - 1, 343]]);
  else if (shot === 6) n = retime(local, [[0, 345], [Math.round(duration * 0.25), 480], [Math.round(duration * 0.62), 781], [duration - 1, 982]]);
  else n = retime(local, [[0, M.R], [duration - 1, CLK[18]]]);
  const w = square ? 1080 : 1920;
  const h = 1080;
  // Unmodified live capture, camera framing only. No branding or constructed UI in product shots.
  return <AbsoluteFill style={{ background: "#d8d2c3" }}><Page clip={shot === 7 ? "full" : "open2"} n={n} fx={square ? 720 : 640} fy={360} zoom={square ? 1 : 1.04} fill={square ? 1280 : 1920} w={w} h={h} /></AbsoluteFill>;
};

export const Open2: React.FC<{ theme: Theme; square: boolean }> = ({ theme, square }) => {
  const f = useCurrentFrame();
  const cuts = square ? CUTS.feed : CUTS.full;
  const shot = cuts.findIndex((end, i) => i > 0 && f < end);
  const index = shot < 0 ? cuts.length - 1 : shot;
  if ([1, 3, 5, square ? 7 : 8].includes(index)) return <Brand theme={theme} square={square} shot={index} />;
  return <Product f={f} shot={index} square={square} start={cuts[index - 1]} end={cuts[index]} />;
};
