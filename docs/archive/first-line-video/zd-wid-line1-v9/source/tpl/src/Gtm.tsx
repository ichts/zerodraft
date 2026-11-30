import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Shot, b } from "./Full";

export const TOTAL = 1690;
export type Version = "A" | "B" | "C";
type Palette = { background: string; text: string; accent: string };
export const PALETTES: Record<Version, Palette> = {
  A: { background: "#281650", text: "#F5FFDB", accent: "#D8FF78" },
  B: { background: "#132B9A", text: "#F0F8FF", accent: "#FFE37A" },
  C: { background: "#064E43", text: "#F2FFDF", accent: "#D7FF5E" },
};
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const map = (f: number, a: number, z: number, start: number, end: number) =>
  interpolate(f, [a, z], [start, end], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Brand: React.FC<{ version: Version; heading: React.ReactNode; secondary?: string; big?: string }> = ({ version, heading, secondary, big }) => {
  const colors = PALETTES[version];
  return <AbsoluteFill style={{ background: colors.background, color: colors.text, padding: "100px 130px", display: "flex", flexDirection: "column", justifyContent: "center", fontFamily: FONT, fontWeight: 800, letterSpacing: "-0.055em" }}>
    {big && <div style={{ fontSize: 310, lineHeight: 0.85, color: colors.accent, fontWeight: 900, marginBottom: 48, fontVariantNumeric: "tabular-nums" }}>{big}</div>}
    <div style={{ fontSize: secondary ? 104 : 130, lineHeight: 1.03, maxWidth: 1660 }}>{heading}</div>
    {secondary && <div style={{ marginTop: 70, fontSize: 50, letterSpacing: "-0.02em", fontWeight: 600, color: colors.accent }}>{secondary}</div>}
  </AbsoluteFill>;
};
const Product: React.FC<{ source: number }> = ({ source }) => <AbsoluteFill><Shot f={Math.round(source)} /></AbsoluteFill>;
const a = (f: number) => {
  if (f < 120) return null;
  if (f < 480) return map(f, 120, 480, 0, b(8));
  if (f < 720) return map(f, 480, 720, b(8), b(24));
  return map(f, 720, 1440, b(24), b(62));
};
const c = (f: number) => f < 120 ? null : f < 1200 ? map(f, 120, 1200, 0, b(52)) : map(f, 1200, 1440, b(52), b(62));

export const Gtm: React.FC<{ version: Version }> = ({ version }) => {
  const f = useCurrentFrame();
  if (f >= 1440) return <Brand version={version} heading={version === "C" ? <>Your turn.<br />60 seconds.</> : "We force you to write it down."} secondary={version === "A" ? "Give it 60 seconds · writeitdown.app" : "writeitdown.app"} />;
  if (version === "A") {
    if (f < 120) return <Brand version="A" heading={<>You said tomorrow.<br /><span style={{ color: PALETTES.A.accent }}>Yesterday.</span></>} />;
    if (f >= 388 && f < 448) return <Brand version="A" heading="No backspace." />;
    if (f >= 620 && f < 690) return <Brand version="A" heading={<>Stop for 8 seconds.<br />It's gone.</>} />;
    if (f >= 720 && f < 795) return <Brand version="A" heading="So you don't stop." />;
    return <Product source={a(f)!} />;
  }
  if (version === "B") {
    if (f < 90) return <Brand version="B" heading={<>Rule 1:<br /><span style={{ color: PALETTES.B.accent }}>No backspace.</span></>} />;
    if (f >= 360 && f < 450) return <Brand version="B" heading={<>Rule 2:<br /><span style={{ color: PALETTES.B.accent }}>Stop for 8 seconds,<br />lose everything.</span></>} />;
    if (f >= 720 && f < 810) return <Brand version="B" heading={<>Rule 3:<br /><span style={{ color: PALETTES.B.accent }}>Just keep going.</span></>} />;
    const source = f < 360 ? map(f, 90, 360, 0, b(8)) : f < 720 ? map(f, 450, 720, b(8), b(24)) : map(f, 810, 1440, b(24), b(62));
    return <Product source={source} />;
  }
  if (f < 120) return <Brand version="C" big="60" heading={<>Can you write for 60 seconds<br />without stopping?</>} />;
  if (f >= 450 && f < 510) return <Brand version="C" heading="Nope. Start over." />;
  if (f >= 1200) return <AbsoluteFill>
    <Product source={c(f)!} />
    <AbsoluteFill style={{ background: "rgba(6, 78, 67, 0.84)" }} />
    <div style={{ position: "absolute", left: 130, top: 450, color: PALETTES.C.text, fontFamily: FONT, fontSize: 130, fontWeight: 800, letterSpacing: "-0.055em" }}>You wrote 74 words.</div>
  </AbsoluteFill>;
  const remaining = f < 510 ? Math.max(37, Math.ceil(map(f, 120, 450, 60, 37))) : Math.max(0, Math.ceil(map(f, 510, 1200, 60, 0)));
  return <AbsoluteFill>
    <Product source={c(f)!} />
    <div style={{ position: "absolute", top: 90, right: 100, width: 220, height: 180, background: PALETTES.C.background, display: "grid", placeItems: "center", color: PALETTES.C.accent, fontFamily: FONT, fontSize: 130, fontWeight: 900, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.08em" }}>{remaining}</div>
  </AbsoluteFill>;
};
