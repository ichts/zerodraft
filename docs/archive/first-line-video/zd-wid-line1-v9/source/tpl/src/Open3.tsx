import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { clamp, COL, MONO, Page, retime } from "./common";
import { b } from "./Full";
import { CLK, M } from "./marks";

export type Theme = "P" | "K";
export const CUTS = {
  // Shot 07 (the denied Backspace) is lengthened to whole beats so the four steps read:
  // type out "trying to" -> more words -> Backspace pressed -> blocked. Later shots shift by 4 beats.
  full: [0, b(4), b(12), b(16), b(24), b(28), b(32), b(40), b(44), b(48), b(52), b(60), b(76), b(84), b(92)],
  feed: [0, b(4), b(12), b(16), b(18), b(22), b(24), b(30), b(32), b(36), b(44), b(48), b(52)],
};
export const BRAND = { full: [1, 3, 5, 6, 8, 13], feed: [1, 3, 5, 6, 8, 12] };
const palette = { P: { bg: "#281650", fg: "#F5FFDB", accent: "#D8FF78" }, K: { bg: "#161616", fg: "#f1f0eb", accent: "#f1f0eb" } };
const font = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const message: Record<number, string> = {
  1: "Always want to write something,",
  3: "but you just can't?",
  5: "We force you to write it down.",
  6: "No backspace.",
  8: "Keep typing, or your draft is gone.",
  12: "We force you to write it down.",
  13: "We force you to write it down.",
};

const Brand: React.FC<{ theme: Theme; square: boolean; shot: number }> = ({ theme, square, shot }) => {
  const colors = palette[theme];
  const ending = shot === (square ? 12 : 13);
  return <AbsoluteFill style={{ background: colors.bg, color: colors.fg, padding: square ? "72px 84px" : "95px 130px", display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: font, fontWeight: 800, letterSpacing: "-0.055em" }}>
    <div style={{ fontSize: square ? 78 : 112, lineHeight: 1.06, maxWidth: square ? 920 : 1660 }}>{message[shot]}</div>
    {ending && <div style={{ fontSize: square ? 37 : 47, fontWeight: 700, letterSpacing: "-0.02em", marginTop: square ? 68 : 76, color: colors.accent }}>Give it 60 seconds · writeitdown.app</div>}
  </AbsoluteFill>;
};

// nb take anchors (tpl/public/nobksp, rec/nb/nb.log): "trying to" done f219, more words done f348,
// Backspace denied f427 (native deny anim ~f427-443), " anyway" done f579, warn f879, wipe f1059.
const NB = { type: 150, p1: 219, w2: 267, w2e: 348, press: 426, hold: 470, t3: 530, t3e: 579, quiet: 860, warn: 878, preWipe: 1030, report: 1085 };
// Camera jolt on the denied press, one entry per frame: x peak 55 px at 1920 wide (scaled to 31 px
// at 1080 square), y at roughly a quarter - one glance must show delete was pressed and stopped.
const JOLT: [number, number][] = [[0, 0], [16, 5], [-28, 9], [44, -7], [-55, 13], [37, -11], [-23, 7], [12, -5], [-6, 3], [3, -2], [0, 0]];
// Shot 07 step boundaries in output frames: [words done, more words start, more words done,
// press, press end]. Press lands on a beat (full local 174 = beat 39, feed local 124 = beat 29).
const STEPS = {
  full: [84, 100, 149, 174, 185],
  feed: [63, 75, 112, 124, 135],
};

const Product: React.FC<{ f: number; shot: number; square: boolean; start: number; end: number }> = ({ f, shot, square, start, end }) => {
  const local = f - start;
  const last = end - start - 1;
  let clip: "nobksp" | "open3" | "full" = "nobksp";
  let n: number;
  if (shot === 2) { clip = "open3"; n = retime(Math.min(local, last - 90), [[0, 103], [last - 90, 235]]); }
  else if (shot === 4) { clip = "open3"; n = retime(Math.min(local, last - (square ? 6 : 55)), [[0, 103], [last - (square ? 6 : 55), 235]]); }
  else if (shot === 7) {
    const [f1, f2, f3, f4, f5] = square ? STEPS.feed : STEPS.full;
    n = retime(local, [[0, NB.type], [f1, NB.p1], [f2, NB.w2], [f3, NB.w2e], [f4, NB.press], [f5, NB.press + 11], [last, NB.hold]]);
  }
  else if (shot === 9) n = retime(local, square ? [[0, NB.t3], [62, NB.t3e], [last, NB.quiet]] : [[0, NB.t3], [42, NB.t3e], [last, NB.quiet]]);
  else if (shot === 10) n = retime(local, square ? [[0, NB.warn], [127, NB.preWipe], [last, NB.report]] : [[0, NB.warn], [63, NB.preWipe], [last, NB.report]]);
  else if (shot === 11 && !square) { clip = "full"; n = retime(local, [[0, M.R], [last, CLK[1]]]); }
  else { clip = "full"; n = M.DL + Math.min(30, Math.floor(local / 5)); }
  const w = square ? 1080 : 1920;
  const kept = clip === "full" && (shot === 12 || shot === 11 && square);
  const deny = shot === 7;
  const [f3, f4] = square ? [STEPS.feed[2], STEPS.feed[3]] : [STEPS.full[2], STEPS.full[3]];
  const ji = local - (f4 - 1);
  const jolt = deny && ji >= 0 && ji < JOLT.length ? JOLT[ji] : null;
  const js = square ? 1080 / 1920 : 1;
  const pressed = deny && local >= f4;
  const warning = pressed;
  const keycapIn = deny && local >= f3 + 2;
  const keyA = keycapIn ? interpolate(local, [f3 + 2, f3 + 10], [0, 1], clamp) : 0;
  const keyX = square ? 710 : 1440;
  const keyY = square ? 775 : 760;
  const line = shot === 7 ? 280 : shot === 9 ? 300 : 360; // the nb take writes at page y≈278
  return <AbsoluteFill style={{ background: COL.wall }}>
    <Page clip={clip} n={n} fx={640} fy={line} zoom={kept ? (square ? 0.86 : 1) : deny ? (square ? 2.45 : 1.85) : shot === 4 ? (square ? 2.15 : 1.75) : (square ? 1 : 1.04)} fill={square ? 1280 : 1920} w={w} h={1080} dx={jolt ? jolt[0] * js : 0} dy={jolt ? jolt[1] * js : 0} />
    {deny && <>
      <div style={{ position: "absolute", inset: square ? 22 : 28, border: `${warning ? 12 : 3}px solid ${warning ? "#ae3f20" : COL.alarm}`, background: warning ? "rgba(174,63,32,.12)" : "transparent", opacity: keycapIn ? 1 : 0, pointerEvents: "none" }} />
      <div style={{ position: "absolute", left: keyX, top: keyY, width: square ? 290 : 340, opacity: keyA, transform: `translateY(${pressed ? 12 : 0}px)` }}>
        <div style={{ height: square ? 130 : 145, display: "grid", placeItems: "center", fontFamily: MONO, fontSize: square ? 29 : 34, fontWeight: 700, letterSpacing: ".04em", color: COL.ink, background: pressed ? "#eddfcc" : COL.paper, border: `4px solid ${pressed ? "#ae3f20" : COL.ink}`, boxShadow: pressed ? "0 2px 0 #5e2a18" : `0 14px 0 ${COL.ink}` }}>⌫ BACKSPACE</div>
        <div style={{ marginTop: square ? 20 : 24, textAlign: "center", fontFamily: MONO, fontSize: square ? 31 : 35, fontWeight: 700, letterSpacing: ".16em", color: COL.alarm, opacity: deny && local >= f4 + 2 ? 1 : 0 }}>BLOCKED.</div>
      </div>
    </>}
  </AbsoluteFill>;
};

export const Open3: React.FC<{ theme: Theme; square: boolean }> = ({ theme, square }) => {
  const f = useCurrentFrame();
  const size = square ? "feed" : "full";
  const cuts = CUTS[size];
  const shot = cuts.findIndex((end, i) => i > 0 && f < end);
  const index = shot < 0 ? cuts.length - 1 : shot;
  if (BRAND[size].includes(index)) return <Brand theme={theme} square={square} shot={index} />;
  return <Product f={f} shot={index} square={square} start={cuts[index - 1]} end={cuts[index]} />;
};
