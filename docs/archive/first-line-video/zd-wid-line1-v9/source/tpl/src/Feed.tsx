// 1:1 15 s feed cut of the full A cut: same take, same grid, same captions voice.
// Frame 0 is the strongest frame: the real warn wash with the numeral 3.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { clamp, COL, easeOut, KeyCap, MONO, Page, retime } from "./common";
import { EndCard } from "./EndCard";
import { AT, b, Caption, punch, shake, Split } from "./Full";
import { CLK, M } from "./marks";

export const FEED_FRAMES = 900;
const S = 1080;
const TOP = 90;
const CAP = 150;
const BH = S - TOP - CAP;

const CAPTIONS: [number, string][] = [
  [0, "STOP FOR 8 SECONDS..."],
  [b(6), "...AND THE DRAFT IS DELETED."],
  [b(9), "NO BACKSPACE."],
  [b(12), "TYPE TO RESTART."],
  [b(16), "KEEP WRITING."],
  [b(20), "FINISH THE MINUTE."],
  [b(26), "COPY IT OUT. NOTHING IS STORED."],
];

const P = { w: S, h: BH, fill: 1280 };

const Shot: React.FC<{ f: number }> = ({ f }) => {
  if (f < b(6)) {
    const n = retime(f, [[0, M.WARN], [b(2), M.WARN + 60], [b(4), M.WARN + 120], [b(6), M.WIPE]]);
    // Stay under ~1.42: at 1.6 the live sentence is clipped on both edges of the 1080 square.
    const step = f < b(2) ? 1.22 : f < b(4) ? 1.28 : 1.34;
    const at = f < b(2) ? -99 : f < b(4) ? b(2) : b(4);
    return <Page clip="full" n={n} fx={640} fy={M.NUMERAL_Y} zoom={step + punch(f, at, 0.06, 10)} {...P} />;
  }
  if (f < b(9)) {
    const n = M.WIPE + (f - b(6));
    const z = 1.1 + punch(f, b(6), 0.9, 10) + interpolate(f, [b(6) + 12, b(9)], [0, 0.4], clamp);
    const s = shake(f, b(6), 22, 22);
    const flash = interpolate(f, [b(6), b(6) + 4], [0.85, 0], clamp);
    return (
      <>
        <Page clip="full" n={n} fx={640} fy={interpolate(f, [b(6), b(9)], [400, AT.report.y], clamp)} zoom={z} {...P} dx={s.x} dy={s.y} />
        <AbsoluteFill style={{ background: COL.paper, opacity: flash }} />
      </>
    );
  }
  if (f < b(12)) {
    const p1 = b(10);
    const n = retime(f, [[b(9), M.DENY - 40], [p1, M.DENY], [b(12), M.DENY + (b(12) - p1)]]);
    const s = { x: shake(f, p1, 10).x + shake(f, p1 + 19, 8).x + shake(f, p1 + 36, 6).x, y: shake(f, p1, 10).y };
    return (
      <>
        <Page clip="full" n={n} fx={640} fy={372} zoom={1.25 + punch(f, p1, 0.08)} {...P} dx={s.x} dy={s.y} />
        <KeyCap f={f} presses={[p1, p1 + 19, p1 + 36]} x={S - 300} y={BH - 230} appear={b(9)} scale={0.8} />
      </>
    );
  }
  if (f < b(14)) {
    const n = retime(f, [[b(12), M.WIPE + 150], [b(14), M.R - 1]]);
    const t = interpolate(f, [b(12), b(14)], [0, 1], { ...clamp, easing: easeOut });
    return <Page clip="full" n={n} fx={640} fy={AT.report.y} zoom={interpolate(t, [0, 1], [1.9, 2.6])} {...P} />;
  }
  if (f < b(16)) {
    const n = M.R + (f - b(14));
    return <Page clip="full" n={n} fx={AT.line.x + 20} fy={AT.line.y - 6} zoom={4.4 + punch(f, b(14), 0.35, 12)} {...P} />;
  }
  if (f < b(20)) {
    const n = retime(f, [[b(16), CLK[40]], [b(20), CLK[5]]]);
    return <Split vertical n={n} w={S} h={BH} zoomIn={interpolate(f, [b(16), b(20)], [0, 0.1])} />;
  }
  if (f < b(22)) {
    const n = retime(f, [[b(20), CLK[4]], [b(22), M.DL]]);
    return <Page clip="full" n={n} fx={AT.clock.x - 14} fy={AT.clock.y + 4} zoom={6.4} {...P} />;
  }
  const n = retime(f, [[b(22), M.DL], [b(30), M.COPY], [b(32), M.COPY + (b(32) - b(30))]]);
  const t = interpolate(f, [b(26), b(30)], [0, 1], { ...clamp, easing: easeOut });
  const z = interpolate(t, [0, 1], [1.12, 2.4]) + punch(f, b(22), 0.3, 12) + punch(f, b(30), 0.12, 10);
  return <Page clip="full" n={n} fx={interpolate(t, [0, 1], [640, M.COPY_X])} fy={interpolate(t, [0, 1], [345, M.COPY_Y])} zoom={z} {...P} />;
};

export const Feed: React.FC = () => {
  const f = useCurrentFrame();
  const inBars = f < b(31);
  const cap = [...CAPTIONS].reverse().find(([at]) => f >= at);
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      {inBars ? (
        <div style={{ position: "absolute", left: 0, top: TOP, width: S, height: BH, overflow: "hidden" }}>
          <Shot f={f} />
        </div>
      ) : (
        <EndCard f={f - b(31)} square beat={b(1)} />
      )}
      {inBars && (
        <>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: TOP, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 22, letterSpacing: "0.2em", color: COL.faint }}>
            WRITE_IT_DOWN
          </div>
          {cap && <Caption key={cap[0]} text={cap[1]} at={cap[0]} f={f} bar={CAP} size={30} />}
        </>
      )}
    </AbsoluteFill>
  );
};
