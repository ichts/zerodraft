// Launch film "No backspace" v9: same cut, pace and total length as v8, with the owner's
// two v9 notes on top of the six v8 edits (K version).
//   band fix: every take is re-recorded at 1280x748, where the room paper (viewport minus
//   the fixed 32px gut) is 1215x683 = 16:9, and the wide camera frames the paper edge to
//   edge (full zoom 1.06, feed zoom 1.60, focal point at the paper centre y=374). The v8
//   beige band was the wall strip above the paper: the 720px takes left the paper 655px
//   tall, and zooms 1.04/1/0.86 could not both fill 1080 output rows and stay inside the
//   paper. The camera now cannot leave the paper, so no frame shows the wall.
//   restart copy: the post-wipe session now types the writer's-block reflection
//   (version 1 of REFLECTIONS; the owner's other options ship on the delivery page),
//   replacing the v8 "Okay, starting over." paragraph. The two draft lines above it stay
//   as context. Recorded in rec/v9 (rec/rec_v9.mjs), seed 7 - all v8 anchors reproduce
//   exactly (220/274/313/361/400/659/959/1139/1295/1737/4895).
// Grid: 145 BPM, whole beats per shot, total 92 beats (full) / 52 beats (feed), the v6/v8
// lengths. Footage: open3b + v7b takes (carried line, dots, deny) and the v9 take
// (two-line draft -> wipe -> restart -> reflection -> session -> kept).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { clamp, COL, easeOut, KeyCap, MONO, Page, retime } from "./common";
import { b } from "./Full";

export type Theme = "P" | "K";

export const CUTS = {
  full: [0, b(4), b(11), b(15), b(22), b(26), b(30), b(40), b(44), b(50), b(56), b(63), b(75), b(81), b(89), b(92)],
  feed: [0, b(4), b(8), b(12), b(16), b(18), b(20), b(26), b(28), b(34), b(40), b(44), b(48), b(52)],
};
export const BRAND = { full: [1, 3, 5, 6, 8, 14], feed: [1, 3, 5, 6, 8, 13] };
const palette = { P: { bg: "#281650", fg: "#F5FFDB", accent: "#D8FF78" }, K: { bg: "#161616", fg: "#f1f0eb", accent: "#f1f0eb" } };
const font = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const message: Record<number, string> = {
  1: "Always want to write something,",
  3: "but you just can't?",
  5: "We force you to write it down.",
  6: "No backspace.",
  8: "Finish it or lose it.", // was "Keep typing, or your draft is gone."
  13: "We force you to write it down.",
  14: "We force you to write it down.",
};

const Brand: React.FC<{ theme: Theme; square: boolean; shot: number }> = ({ theme, square, shot }) => {
  const colors = palette[theme];
  const ending = shot === (square ? 13 : 14);
  return <AbsoluteFill style={{ background: colors.bg, color: colors.fg, padding: square ? "72px 84px" : "95px 130px", display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: font, fontWeight: 800, letterSpacing: "-0.055em" }}>
    <div style={{ fontSize: square ? 78 : 112, lineHeight: 1.06, maxWidth: square ? 920 : 1660 }}>{message[shot]}</div>
    {ending && <div style={{ fontSize: square ? 37 : 47, fontWeight: 700, letterSpacing: "-0.02em", marginTop: square ? 68 : 76, color: colors.accent }}>Give it 60 seconds · writeitdown.app</div>}
  </AbsoluteFill>;
};

// v7b take anchors (rec/v7b.log): phrase done f219, dots f274/313/361, deny press f516/517.
const V7 = { carry: 221, d1: 274, d2: 313, d3: 361, settle: 376, hold: 470, pre: 486, press: 516, denied: 545, blocked: 600 };
// v9 take anchors (rec/v9.log) - identical to the v8 take up to the restart (same seed),
// then the reflection lines (refl1/refl2) and the wrapped reflection prose to the deadline.
const V8 = {
  dotsDone: 370, enter1: 400, l2end: 659, warn: 959, n3: 966, n2: 1026, n1: 1086, wipe: 1139, flash: 1145, report: 1155,
  restart: 1295, rline2: 1737, refl1: 2121, refl2: 2524, dl: 4895, words: 101,
};
// All v9 takes are 1280x748; the paper is the viewport minus the 32px gut (x 32-1247,
// y 32-715). Canonical wide camera: the paper fills the frame, focal point at the paper
// centre (fy 374). full zoom 1.06 shows page rows 34.4-713.6; feed zoom 1.60 shows
// rows 36.5-711.5 and cols 302-978 (the square crop trades the corner chrome for the
// no-band rule; the clock stays in every full wide shot).
const LH = 748;
const CAM = { full: 1.06, feed: 1.6, fy: 374 };

// The jia-full deny, measured frame by frame (jia-full.mp4 198-290): on each Backspace
// press the page carries a (+3,-14) offset held for the whole deny window (92 frames),
// each press adds a 5-frame horizontal wobble [+16,-14,+15,-5,+8] starting 5 frames
// after the press, presses land every 15 frames, and the page snaps back at release.
const JIA_WOBBLE = [16, -14, 15, -5, 8];
const denyOffset = (local: number, press: number, release: number): [number, number] => {
  if (local < press || local >= release) return [0, 0];
  let dx = 3;
  for (let k = 0; k < 3; k++) {
    const p = press + k * 15;
    const w = local - (p + 5);
    if (w >= 0 && w < JIA_WOBBLE.length) dx = JIA_WOBBLE[w];
  }
  return [dx, -14];
};

// The jia-full deny presentation on the carried line: keycap fades in, three DELETE
// presses land every 15 frames, each press flashes the frame red and shakes the page
// with the measured jia offset table, then everything snaps back at the release.
const DENY = { full: { key: [1010, 640], appear: 29, press: 74, release: 166, out: 186 }, feed: { key: [600, 648], appear: 28, press: 40, release: 132, out: 152 } };

// The verdict screen: the wiped page carries ONLY the red line. The product's own
// "Start typing." prompt and wipe report are covered (film-voice staging, marked in
// the delivery page); the room chrome (clock, word count, ESC) stays.
const Gone: React.FC<{ f: number; square: boolean; text: string }> = ({ f, square, text }) => {
  // page coords measured on the v9 report page (rec/v9 f1155-1160): Start typing.
  // x575-704 y278-303, report block + divider y622-677; red line at the paper slot the
  // v8 verdict used (~48% down the paper)
  const s = (square ? CAM.feed * 1280 : CAM.full * 1920) / 1280;
  const fy = CAM.fy;
  const w2 = square ? 540 : 960;
  const box = (x0: number, y0: number, x1: number, y1: number) => ({
    position: "absolute" as const,
    left: w2 + (x0 - 640) * s,
    top: 540 + (y0 - fy) * s,
    width: (x1 - x0) * s,
    height: (y1 - y0) * s,
    background: "rgb(247,245,233)",
    pointerEvents: "none" as const,
  });
  const o = interpolate(f, [4, 12], [0, 1], { ...clamp, easing: easeOut });
  const size = square ? 44 : 54;
  const y = 540 + (359 - fy) * s;
  return <>
    <div style={box(555, 268, 725, 314)} />
    <div style={box(285, 600, 995, 697)} />
    <div style={{ position: "absolute", left: 0, right: 0, top: y - size / 2, display: "flex", justifyContent: "center", opacity: o, pointerEvents: "none" }}>
      <div style={{ fontFamily: MONO, fontWeight: 600, fontSize: size, letterSpacing: "0.14em", color: COL.alarm }}>{text}</div>
    </div>
  </>;
};

const Product: React.FC<{ f: number; shot: number; square: boolean; start: number; end: number; gone: string }> = ({ f, shot, square, start, end, gone }) => {
  const local = f - start;
  const last = end - start - 1;
  let clip: "nobksp" | "open3b" | "full" | "v7b" | "v9" = "nobksp";
  let n: number;
  let zoom = square ? CAM.feed : CAM.full;
  let fy = CAM.fy;
  if (shot === 2) { clip = "open3b"; n = retime(local, square ? [[0, 103], [43, 235], [last, 235]] : [[0, 103], [83, 235], [last, 235]]); }
  else if (shot === 4) {
    clip = "v7b"; zoom = square ? 2.15 : 1.75;
    n = retime(local, square
      ? [[0, V7.carry], [23, V7.carry], [25, V7.d1], [48, V7.d1], [50, V7.d2], [73, V7.d2], [75, V7.d3], [96, V7.d3], [98, V7.hold]]
      : [[0, V7.carry], [48, V7.carry], [50, V7.d1], [73, V7.d1], [75, V7.d2], [98, V7.d2], [100, V7.d3], [124, V7.d3], [126, V7.settle], [last, V7.hold]]);
  } else if (shot === 7) {
    // closeup: the typing line sits ~14 rows lower in the 748px takes, fy keeps the
    // line at the same output height the v8 deny had
    clip = "v7b"; zoom = square ? 2.45 : 1.85; fy = 294;
    n = retime(local, square
      ? [[0, V7.hold], [24, V7.pre], [64, 505], [74, V7.press], [102, V7.denied], [last, V7.blocked]]
      : [[0, V7.hold], [29, V7.pre], [69, 505], [74, V7.press], [102, V7.denied], [last, V7.blocked]]);
  } else if (shot === 9) {
    clip = "v9";
    n = retime(local, [[0, V8.dotsDone], [12, V8.dotsDone], [14, V8.enter1], [126, V8.l2end], [last, V8.warn]]);
  } else if (shot === 10) {
    clip = "v9";
    n = retime(local, [[0, V8.warn], [25, V8.n3], [75, V8.n2], [125, V8.n1], [146, V8.wipe], [147, V8.flash], [last, V8.flash]]);
  } else if (shot === 11) {
    clip = "v9";
    n = retime(local, square
      ? [[0, V8.report], [60, V8.report + 40], [70, V8.restart], [last, V8.restart + 28]]
      : [[0, V8.report], [100, V8.report + 40], [118, V8.restart], [last, V8.restart + 55]]);
  } else if (shot === 12 && !square) {
    // the sentence retypes at a readable pace, then the reflection and the long session
    // run to the deadline
    clip = "v9"; n = retime(local, [[0, V8.restart], [80, V8.rline2], [last, V8.dl - 50]]);
  } else { clip = "v9"; n = V8.dl + Math.min(30, Math.floor(local / 5)); }
  const w = square ? 1080 : 1920;
  const deny = shot === 7;
  const d = DENY[square ? "feed" : "full"];
  const js = square ? 1080 / 1920 : 1;
  const [ox, oy] = deny ? denyOffset(local, d.press, d.release) : [0, 0];
  const presses = deny ? [d.press, d.press + 15, d.press + 30] : [];
  const pressed = deny && local >= d.press;
  const released = deny && local >= d.release;
  const since = local - d.press;
  const borderIn = deny ? interpolate(local, [d.appear - 8, d.appear], [0, 1], clamp) : 0;
  const overlayOut = deny ? 1 - interpolate(local, [d.release, d.out], [0, 1], clamp) : 1;
  // each press flashes the frame red for 9 frames, then the hairline ramps to orange
  const flash = presses.reduce((m, p) => Math.max(m, local >= p && local - p < 9 ? 1 - (local - p) / 9 : 0), 0);
  const ramp = pressed ? Math.min(1, since / Math.max(1, d.release - d.press)) : 0;
  const red = [174, 63, 32];
  const orange = [200, 122, 46];
  const bc = red.map((v, i) => Math.round(v + (orange[i] - v) * ramp));
  const wFull = 3 + 9 * flash;
  const bw = square ? wFull * 1080 / 1920 + 0.5 : wFull;
  return <AbsoluteFill style={{ background: COL.wall }}>
    <Page clip={clip} n={n} fx={640} fy={fy} zoom={zoom} fill={square ? 1280 : 1920} w={w} h={1080} dx={ox * js} dy={oy * js} ih={LH} />
    {deny && <>
      <div style={{ position: "absolute", inset: square ? 22 : 28, border: `${bw}px solid rgb(${bc.join(",")})`, background: pressed && !released ? `rgba(174,63,32,${0.10 * (1 - ramp * 0.4)})` : "transparent", opacity: borderIn * overlayOut, pointerEvents: "none" }} />
      <div style={{ opacity: overlayOut }}>
        <KeyCap f={local} presses={presses} x={d.key[0]} y={d.key[1]} appear={d.appear} scale={square ? 0.9 : 1} />
      </div>
    </>}
    {shot === 11 && <Gone f={local} square={square} text={gone} />}
  </AbsoluteFill>;
};

// Candidate copy for the owner to pick from (rendered side by side on real frames in the
// delivery page). Default: the first. The block-research phrasings are folded in as the
// last entries (data/zd-wid-block-research/report.md). The restart line was dropped per
// owner feedback: the natural clear-and-retype reads without a caption.
export const GONE_CANDIDATES = ["Your draft is gone.", "Gone. All of it.", "Nothing saved. Gone.", "You stopped. The draft is gone.", "Silence wiped the page."];

// The post-wipe reflection candidates (v9): what the writer types after the two draft
// lines, replacing the v8 "Okay, starting over." paragraph. Version 1 is in the film
// (rec/rec_v9.mjs R1/R2/RTXT); the others ship on the delivery page for the owner to
// pick - same anchors, one re-record to swap. Voice per the owner: first person, spoken,
// short sentences, forward-only, no therapy or diagnosis tone. The "fixing the sentence
// before I finish it" line follows Elbow 1973 / Rose 1984 on editing while writing
// (data/zd-wid-block-research/report.md).
export const REFLECTIONS = [
  {
    lines: ["I read somewhere this is called writer's block.", "Maybe I keep fixing the sentence before I finish it."],
    prose: "I get a few words in, then I stop to weigh them, and the line dies there. Other nights I wait for a better first sentence. It never comes. So the page stays thin and I say I will start tomorrow. Not this time. I keep typing and I do not fix a thing. The first line can be rough. All of it can. I keep going until the clock runs out.",
  },
  {
    lines: ["I read somewhere this is called writer's block.", "I think I edit while I type. The sentence is never good enough, so it never gets finished."],
    prose: "I keep starting over to get the first line right. That is the problem. The first line does not need to be right. It needs to exist. So tonight I leave the rough words where they fall and keep moving until the timer runs out.",
  },
  {
    lines: ["So this is writer's block.", "I keep fixing the sentence before I finish it."],
    prose: "Then I wait for a better one. Then the minute is gone and the page is still empty. Fine. No fixing now. I write the next word, and the next, badly, all the way to the end.",
  },
];

export const Open8: React.FC<{ theme: Theme; square: boolean; gone?: string }> = ({ theme, square, gone }) => {
  const f = useCurrentFrame();
  const size = square ? "feed" : "full";
  const cuts = CUTS[size];
  const shot = cuts.findIndex((end, i) => i > 0 && f < end);
  const index = shot < 0 ? cuts.length - 1 : shot;
  if (BRAND[size].includes(index)) return <Brand theme={theme} square={square} shot={index} />;
  return <Product f={f} shot={index} square={square} start={cuts[index - 1]} end={cuts[index]} gone={gone ?? GONE_CANDIDATES[0]} />;
};
