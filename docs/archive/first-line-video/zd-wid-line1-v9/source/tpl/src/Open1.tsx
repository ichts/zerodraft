import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Shot, b } from "./Full";
import { Page, retime } from "./common";
import { M, CLK } from "./marks";

export type Theme = "P" | "K";
const palettes = {
  P: { bg: "#281650", text: "#F5FFDB", accent: "#D8FF78" },
  K: { bg: "#161616", text: "#f1f0eb", accent: "#f1f0eb" },
};
const font = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const question = <>Always want to write something,<br />but you just can't?</>;
const feedQuestion = <>Always want to<br />write something,<br />but you just can't?</>;

const Brand: React.FC<{ theme: Theme; square: boolean; kind: "opening" | "end"; answer?: boolean }> = ({ theme, square, kind, answer }) => {
  const p = palettes[theme];
  const ending = kind === "end";
  const inverse = ending && theme === "K";
  const bg = inverse ? "#f1f0eb" : p.bg;
  const fg = inverse ? "#161616" : p.text;
  return <AbsoluteFill style={{ background: bg, color: fg, padding: square ? "90px 76px" : "100px 130px", display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: inverse ? 'Newsreader, Georgia, serif' : font, fontWeight: 800, letterSpacing: inverse ? "-0.045em" : "-0.055em" }}>
    {!ending && <div style={{ fontSize: square ? 92 : 116, lineHeight: 1.02, maxWidth: square ? 930 : 1660 }}>{square ? feedQuestion : question}</div>}
    {answer && <div style={{ fontSize: square ? 84 : 112, lineHeight: 1.03, marginTop: square ? 62 : 80, color: p.accent, maxWidth: square ? 930 : 1660 }}>We force you to<br />write it down.</div>}
    {ending && <><div style={{ fontSize: square ? 82 : 110, lineHeight: 1.04, maxWidth: square ? 930 : 1660 }}>We force you to<br />write it down.</div><div style={{ marginTop: square ? 64 : 76, fontFamily: font, fontSize: square ? 37 : 50, fontWeight: 700, letterSpacing: "-0.02em", color: inverse ? "#f1f0eb" : p.accent, background: inverse ? "#161616" : "transparent", padding: inverse ? "16px 22px" : 0, alignSelf: "flex-start" }}>Give it 60 seconds · writeitdown.app</div></>}
  </AbsoluteFill>;
};

const Punch: React.FC<{ theme: Theme; square: boolean; text: React.ReactNode }> = ({ theme, square, text }) => <AbsoluteFill style={{ background: theme === "P" ? "rgba(40,22,80,0.91)" : "rgba(22,22,22,0.91)", color: palettes[theme].text, display: "flex", alignItems: "center", padding: square ? "70px 76px" : "100px 130px", fontFamily: font, fontSize: square ? 91 : 132, fontWeight: 800, letterSpacing: "-0.055em", lineHeight: 1.02 }}><div>{text}</div></AbsoluteFill>;

const sourceFull = (f: number) => {
  if (f < 480) return (f - 180) * b(8) / 300;
  if (f < 720) return b(8) + (f - 480) * b(16) / 240;
  return b(24) + (f - 720) * b(38) / 720;
};
const sourceFeed = (f: number) => f < 360 ? (f - 180) * b(8) / 180 : f < 600 ? b(8) + (f - 360) * b(16) / 240 : b(24) + (f - 600) * b(15) / 300;

const SquareProduct: React.FC<{ source: number }> = ({ source }) => {
  const f = Math.max(0, Math.round(source));
  let n: number;
  let fy = 360;
  let zoom = 1.28;
  if (f < b(8)) { n = retime(f, [[0, M.K1 + 113], [b(6), M.DENY], [b(8), M.DENY + 50]]); zoom = 1.45; }
  else if (f < b(16)) { n = retime(f, [[b(8), M.STOP - 69], [b(10), M.WARN], [b(14), M.WARN + 120], [b(16), M.WIPE]]); fy = f < b(10) ? 330 : 470; zoom = 1.25; }
  else if (f < b(24)) { n = retime(f, [[b(16), M.WIPE], [b(24), M.R - 1]]); fy = 500; }
  else { n = retime(f, [[b(24), M.R], [b(32), CLK[34]], [b(39), CLK[16]]]); zoom = 1.3; }
  return <Page clip="full" n={n} fx={640} fy={fy} zoom={zoom} fill={1280} w={1080} h={1080} />;
};

export const Open1: React.FC<{ theme: Theme; square: boolean }> = ({ theme, square }) => {
  const f = useCurrentFrame();
  const end = square ? 720 : 1440;
  const opening = square ? 180 : 180;
  const answerAt = 120;
  if (f < opening) return <Brand theme={theme} square={square} kind="opening" answer={f >= answerAt} />;
  if (f >= end) return <Brand theme={theme} square={square} kind="end" />;
  const source = square ? sourceFeed(f) : sourceFull(f);
  const overlay = square
    ? f >= 290 && f < 335 ? "No backspace." : f >= 470 && f < 535 ? <>Stop for 8 seconds.<br />It's gone.</> : null
    : f >= 390 && f < 445 ? "No backspace." : f >= 550 && f < 615 ? <>Stop for 8 seconds.<br />It's gone.</> : f >= 790 && f < 860 ? "So you finally write." : null;
  return <AbsoluteFill style={{ background: "#f1f0eb" }}>
    {square ? <SquareProduct source={source} /> : <Shot f={Math.max(0, Math.round(source))} />}
    {overlay && <Punch theme={theme} square={square} text={overlay} />}
  </AbsoluteFill>;
};
