// A "EIGHT SECONDS" full cut - 1920x1080, 60 fps, 145 BPM (Epical Drums 01), 28.2 s.
// Every pixel inside the letterbox is the one continuous live take (rec/full): only camera, speed,
// framing and captions are added. Split tiles are crops of the SAME source frame (real clock / count).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { beatGrid, clamp, COL, easeOut, KeyCap, MONO, Page, rand, retime } from "./common";
import { EndCard } from "./EndCard";
import { CLK, M } from "./marks";

export const BPM = 145;
export const b = beatGrid(BPM);
export const FULL_FRAMES = 1690;
const W = 1920;
const H = 1080;
const BAR = 96;

export const punch = (f: number, at: number, amt: number, dur = 14) =>
  f < at ? 0 : amt * (1 - interpolate(f, [at, at + dur], [0, 1], { ...clamp, easing: easeOut }));
export const shake = (f: number, at: number, amp: number, dur = 18) => {
  if (f < at || f > at + dur) return { x: 0, y: 0 };
  const k = 1 - (f - at) / dur;
  return { x: (rand(f) - 0.5) * 2 * amp * k, y: (rand(f + 99) - 0.5) * 2 * amp * k };
};

// page-space anchors (CSS px of the 1280x720 page), measured on the recording
export const AT = {
  line: { x: 640, y: 357 }, // the zen writing line
  clock: { x: 1206, y: 61 },
  count: { x: 1192, y: 646 },
  report: { x: 640, y: 598 },
};

export const Caption: React.FC<{ text: string; at: number; f: number; bar: number; size?: number }> = ({ text, at, f, bar, size = 34 }) => {
  const t = interpolate(f, [at, at + 6], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: bar,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontFamily: MONO,
        fontWeight: 600,
        fontSize: size,
        letterSpacing: "0.22em",
        color: COL.paper,
        opacity: at === 0 ? 1 : t,
        transform: `translateY(${(1 - t) * 18}px)`,
      }}
    >
      {text}
    </div>
  );
};

// Text on the left, the real clock and word count of the same frame on the right.
// `s` = output px per page CSS px.
export const Split: React.FC<{ n: number; w: number; h: number; vertical?: boolean; zoomIn?: number }> = ({ n, w, h, vertical, zoomIn = 0 }) => {
  const G = 14;
  if (vertical) {
    const top = Math.round(h * 0.6);
    const tw = (w - G) / 2;
    const th = h - top - G;
    return (
      <AbsoluteFill style={{ background: COL.ink }}>
        <Page clip="full" n={n} fx={AT.line.x} fy={AT.line.y - 70} zoom={1.3 + zoomIn} fill={1280} w={w} h={top} />
        <div style={{ position: "absolute", left: 0, top: top + G, width: tw, height: th, overflow: "hidden" }}>
          <Page clip="full" n={n} fx={AT.clock.x} fy={AT.clock.y} zoom={4.4} fill={1280} w={tw} h={th} />
        </div>
        <div style={{ position: "absolute", left: tw + G, top: top + G, width: tw, height: th, overflow: "hidden" }}>
          <Page clip="full" n={n} fx={AT.count.x} fy={AT.count.y} zoom={3.3} fill={1280} w={tw} h={th} />
        </div>
      </AbsoluteFill>
    );
  }
  const left = 1250;
  const tw = w - left - G;
  const th = (h - G) / 2;
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      <Page clip="full" n={n} fx={AT.line.x} fy={AT.line.y - 60} zoom={1.45 + zoomIn} fill={1280} w={left} h={h} />
      <div style={{ position: "absolute", left: left + G, top: 0, width: tw, height: th, overflow: "hidden" }}>
        <Page clip="full" n={n} fx={AT.clock.x} fy={AT.clock.y} zoom={5.2} fill={1280} w={tw} h={th} />
      </div>
      <div style={{ position: "absolute", left: left + G, top: th + G, width: tw, height: th, overflow: "hidden" }}>
        <Page clip="full" n={n} fx={AT.count.x} fy={AT.count.y} zoom={3.8} fill={1280} w={tw} h={th} />
      </div>
    </AbsoluteFill>
  );
};

const DENY2 = b(6) + 19;
const DENY3 = b(6) + 36;

const CAPTIONS: [number, string][] = [
  [0, "YOU GET SIXTY SECONDS."],
  [b(6), "NO BACKSPACE."],
  [b(8), "NOW STOP TYPING."],
  [b(10), ""],
  [b(16), "EIGHT SECONDS OF SILENCE. DRAFT DELETED."],
  [b(20), "SO START AGAIN."],
  [b(24), "SIXTY NEW SECONDS."],
  [b(28), "KEEP WRITING."],
  [b(32), "DON'T STOP."],
  [b(44), "FINISH THE MINUTE."],
  [b(52), "THE DRAFT IS KEPT."],
  [b(56), "COPY IT OUT. NOTHING IS STORED."],
];

// band (letterboxed) shots, drawn in full-frame coordinates; the band crops them
export const Shot: React.FC<{ f: number }> = ({ f }) => {
  const P = { w: W, h: H, fill: W };
  if (f < b(8)) {
    // session 1: close typing -> pull back -> three blocked backspaces (real deny shake + hairline)
    const n = retime(f, [[0, M.K1 + 113], [b(4), M.K1 + 238], [b(6), M.DENY], [b(8), M.DENY + (b(8) - b(6))]]);
    const z = f < b(4) ? interpolate(f, [0, b(4)], [2.6, 2.85]) : f < b(6) ? interpolate(f, [b(4), b(6)], [1.9, 1.6]) : 0.97 + punch(f, b(6), 0.08);
    const s = { x: shake(f, b(6), 12).x + shake(f, DENY2, 9).x + shake(f, DENY3, 7).x, y: shake(f, b(6), 12).y };
    return (
      <>
        <Page clip="full" n={n} fx={640} fy={f < b(6) ? 356 : 372} zoom={z} {...P} dx={s.x} dy={s.y} />
        {f >= b(4) && <KeyCap f={f} presses={[b(6), DENY2, DENY3]} x={W - 330} y={H - BAR - 250} appear={b(4)} />}
      </>
    );
  }
  if (f < b(10)) {
    // the last words, then five silent seconds compressed ~8x
    const n = retime(f, [[b(8), M.STOP - 69], [b(8) + 16, M.STOP - 23], [b(10), M.WARN - 1]]);
    const z = interpolate(f, [b(8), b(10)], [1.0, 1.25]) + punch(f, b(8), 0.15);
    return <Page clip="full" n={n} fx={760} fy={330} zoom={z} {...P} />;
  }
  if (f < b(16)) {
    // warn: numerals 3/2/1 land on beats 10/12/14
    const n = retime(f, [[b(10), M.WARN], [b(12), M.WARN + 60], [b(14), M.WARN + 120], [b(16), M.WIPE]]);
    const step = f < b(12) ? 1.45 : f < b(14) ? 1.75 : 2.1;
    const at = f < b(12) ? b(10) : f < b(14) ? b(12) : b(14);
    return <Page clip="full" n={n} fx={640} fy={470} zoom={step + punch(f, at, 0.12, 10)} {...P} />;
  }
  if (f < b(20)) {
    // wipe on the drum hit: real 200 ms deep cut, then the report
    const n = M.WIPE + (f - b(16));
    const z = 1.0 + punch(f, b(16), 0.9, 10) + interpolate(f, [b(16) + 12, b(20)], [0, 0.3], clamp);
    const s = shake(f, b(16), 26, 22);
    const flash = interpolate(f, [b(16), b(16) + 4], [0.85, 0], clamp);
    return (
      <>
        <Page clip="full" n={n} fx={640} fy={interpolate(f, [b(16), b(20)], [360, 500], clamp)} zoom={z} {...P} dx={s.x} dy={s.y} />
        <AbsoluteFill style={{ background: COL.paper, opacity: flash }} />
      </>
    );
  }
  if (f < b(24)) {
    // NEW: the report line "... TYPE TO RESTART." - slow push while the room waits
    const n = retime(f, [[b(20), M.WIPE + (b(20) - b(16))], [b(24), M.R - 1]]);
    const t = interpolate(f, [b(20), b(24)], [0, 1], { ...clamp, easing: easeOut });
    return <Page clip="full" n={n} fx={640} fy={interpolate(t, [0, 1], [500, AT.report.y])} zoom={interpolate(t, [0, 1], [1.4, 2.5])} {...P} />;
  }
  if (f < b(28)) {
    // NEW detail 1: first keystroke of the restart on the downbeat, letters appear one by one (1x)
    const n = M.R + (f - b(24));
    const z = interpolate(f, [b(24), b(28)], [3.3, 3.0]) + punch(f, b(24), 0.25, 12);
    return <Page clip="full" n={n} fx={AT.line.x + interpolate(f, [b(24), b(28)], [0, 60], clamp)} fy={AT.line.y - 6} zoom={z} {...P} />;
  }
  if (f < b(32)) {
    // NEW: sped-up writing, text + real clock + real count (~5x): 0:42 -> 0:34
    const n = retime(f, [[b(28), CLK[42]], [b(32), CLK[34]]]);
    return <SplitBand n={n} zoomIn={interpolate(f, [b(28), b(32)], [0, 0.08]) + punch(f, b(28), 0.1, 10)} />;
  }
  if (f < b(36)) {
    // NEW detail 2: lines accumulating, letters appearing, real time
    const n = M.DETAIL2 + (f - b(32));
    const z = interpolate(f, [b(32), b(36)], [2.0, 2.25]) + punch(f, b(32), 0.15, 10);
    return <Page clip="full" n={n} fx={AT.line.x} fy={AT.line.y - 40} zoom={z} {...P} />;
  }
  if (f < b(44)) {
    // NEW: sped-up writing continues (~6.5x): 0:30 -> 0:08
    const n = retime(f, [[b(36), CLK[30]], [b(44), CLK[8]]]);
    return <SplitBand n={n} zoomIn={interpolate(f, [b(36), b(44)], [0, 0.14]) + punch(f, b(36), 0.1, 10)} />;
  }
  if (f < b(48)) {
    // NEW: slowing toward the end (~2.4x): 0:07 -> 0:04
    const n = retime(f, [[b(44), CLK[7]], [b(48), CLK[4] + 30]]);
    return <SplitBand n={n} zoomIn={0.16 + punch(f, b(44), 0.1, 10)} />;
  }
  if (f < b(52)) {
    // NEW: clock close-up, the last seconds tick on the beat: 0:03 / 0:02 / 0:01 -> kept on the drum hit
    const n = retime(f, [[b(48), CLK[3]], [b(49), CLK[2]], [b(50), CLK[1]], [b(52), M.DL]]);
    const z = interpolate(f, [b(48), b(52)], [4.2, 4.8]) + punch(f, b(49), 0.08, 8) + punch(f, b(50), 0.08, 8);
    return <Page clip="full" n={n} fx={AT.clock.x - 24} fy={AT.clock.y + 4} zoom={z} {...P} />;
  }
  // kept page, receipt, COPY TEXT -> COPIED on beat 60
  const n = retime(f, [[b(52), M.DL], [b(60), M.COPY], [b(62), M.COPY + (b(62) - b(60))]]);
  const t = interpolate(f, [b(56), b(60)], [0, 1], { ...clamp, easing: easeOut });
  const z = interpolate(t, [0, 1], [1.08, 2.3]) + punch(f, b(52), 0.35, 12) + punch(f, b(60), 0.12, 10);
  const shift = interpolate(f, [b(52), b(56)], [0, 1], { ...clamp, easing: easeOut });
  return <Page clip="full" n={n} fx={interpolate(t, [0, 1], [640, M.COPY_X])} fy={interpolate(t, [0, 1], [330 + 30 * shift, M.COPY_Y])} zoom={z} {...P} />;
};

const SplitBand: React.FC<{ n: number; zoomIn?: number }> = ({ n, zoomIn }) => (
  <div style={{ position: "absolute", left: 0, top: BAR, width: W, height: H - 2 * BAR }}>
    <Split n={n} w={W} h={H - 2 * BAR} zoomIn={zoomIn} />
  </div>
);

export const Full: React.FC = () => {
  const f = useCurrentFrame();
  const inBars = f < b(62);
  const cap = [...CAPTIONS].reverse().find(([at]) => f >= at);
  return (
    <AbsoluteFill style={{ background: COL.ink }}>
      {inBars ? (
        <AbsoluteFill style={{ top: BAR, bottom: BAR, height: "auto", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: -BAR, width: W, height: H }}>
            <Shot f={f} />
          </div>
        </AbsoluteFill>
      ) : (
        <EndCard f={f - b(62)} beat={b(1)} />
      )}
      {inBars && (
        <>
          <div style={{ position: "absolute", top: 0, left: 60, height: BAR, display: "flex", alignItems: "center", fontFamily: MONO, fontSize: 22, letterSpacing: "0.2em", color: COL.faint }}>
            WRITE_IT_DOWN
          </div>
          <div style={{ position: "absolute", top: 0, right: 60, height: BAR, display: "flex", alignItems: "center", fontFamily: MONO, fontSize: 22, letterSpacing: "0.2em", color: COL.faint }}>
            RECORDED ON WRITEITDOWN.APP
          </div>
          {cap && <Caption key={cap[0]} text={cap[1]} at={cap[0]} f={f} bar={BAR} />}
        </>
      )}
    </AbsoluteFill>
  );
};
