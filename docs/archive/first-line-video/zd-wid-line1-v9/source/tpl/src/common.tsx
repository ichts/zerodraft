// Shared: brand tokens (from live writeitdown.app site.css, light theme), fonts, beat grid,
// footage frame lookup and a 2D "camera" over the recorded page.
import React, { useLayoutEffect, useRef } from "react";
import { cancelRender, continueRender, delayRender, Easing, interpolate, staticFile } from "remotion";

export const COL = {
  wall: "#d8d2c3",
  paper: "#f7f4ea",
  ink: "#1a1813",
  mute: "#6f6a5d",
  faint: "#b3ada0",
  alarm: "#8f4405",
  washPaper: "#ebdfce",
  deepPaper: "#decab3",
};
export const MONO = "WidMono, 'IBM Plex Mono', monospace";
export const SERIF = "WidSerif, Newsreader, Georgia, serif";

const fontHandle = delayRender("fonts");
Promise.all(
  [
    ["WidMono", "fonts/plex400.woff2", "400"],
    ["WidMono", "fonts/plex500.woff2", "500"],
    ["WidMono", "fonts/plex600.woff2", "600"],
    ["WidMono", "fonts/plex700.woff2", "700"],
    ["WidSerif", "fonts/news.woff2", "200 800"],
  ].map(async ([family, file, weight]) => {
    const f = new FontFace(family, `url(${staticFile(file)})`, { weight });
    await f.load();
    document.fonts.add(f);
  }),
).then(() => continueRender(fontHandle));

export const FPS = 60;
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.77, 0, 0.175, 1);
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

// beat n -> video frame for a given BPM (beat 0 = frame 0 = music in-point)
export const beatGrid = (bpm: number) => (n: number) => Math.round((n * 60 * FPS) / bpm);

// recorded clip: one continuous live take, 60 fps, 1280x720 CSS px at 2x
import { FRAMES } from "./marks";
export const CLIPS = { full: FRAMES, open2: 991, open3: 415, nobksp: 1215, v7: 1033, v8: 5147, open3b: 415, v7b: 1033, v9: 5147 } as const;
export type Clip = keyof typeof CLIPS;
export const frameSrc = (clip: Clip, n: number) =>
  staticFile(`${clip}/f${String(Math.min(CLIPS[clip], Math.max(1, Math.round(n)))).padStart(4, "0")}.jpg`);

// piecewise-linear retime: map output frame -> source file number
export const retime = (f: number, points: [number, number][]) =>
  interpolate(f, points.map((p) => p[0]), points.map((p) => p[1]), clamp);

// The recorded page, framed by a 2D camera: (fx, fy) in page CSS px lands at the viewport
// centre (plus optional offset), zoom 1 = the 1280-wide page fills `fill` output px.
// Drawn into a canvas with a source crop: scaling a 2560x1440 <img> up to 5000+ px as a DOM
// layer produced random tiled/garbage frames in headless render, a canvas draw does not.
export const Page: React.FC<{
  clip: Clip;
  n: number;
  fx: number;
  fy: number;
  zoom: number;
  fill: number;
  w: number;
  h: number;
  dx?: number;
  dy?: number;
  ih?: number;
  style?: React.CSSProperties;
}> = ({ clip, n, fx, fy, zoom, fill, w, h, dx = 0, dy = 0, ih = 720, style }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const src = frameSrc(clip, n);
  const s = (zoom * fill) / 1280;
  useLayoutEffect(() => {
    const handle = delayRender(`page ${src}`);
    const img = new Image();
    img.src = src;
    img
      .decode()
      .then(() => {
        const c = ref.current!;
        const g = c.getContext("2d")!;
        g.fillStyle = COL.wall;
        g.fillRect(0, 0, w, h);
        g.imageSmoothingEnabled = true;
        g.imageSmoothingQuality = "high";
        // image px are 2x CSS px; ih is the recorded page's logical height (720 for the
        // legacy takes, 748 for the v9 takes whose paper is exactly 16:9)
        g.drawImage(img, w / 2 + dx - fx * s, h / 2 + dy - fy * s, 1280 * s, ih * s);
        continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [src, s, fx, fy, dx, dy, w, h, ih]);
  return <canvas ref={ref} width={w} height={h} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, ...style }} />;
};

// deterministic pseudo-random for shakes/particles
export const rand = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// A backspace keycap that sinks on each press and flashes the product's own word "BLOCKED."
// (room.js announces "BLOCKED. FORWARD ONLY." on every denied key).
export const KeyCap: React.FC<{ f: number; presses: number[]; x: number; y: number; appear: number; scale?: number }> = ({
  f,
  presses,
  x,
  y,
  appear,
  scale = 1,
}) => {
  const last = [...presses].reverse().find((p) => f >= p);
  const down = last !== undefined && f - last < 7 ? 1 - (f - last) / 7 : 0;
  const seen = last !== undefined;
  const a = interpolate(f, [appear, appear + 8], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `scale(${scale})`, transformOrigin: "0 0", opacity: a }}>
      <div
        style={{
          width: 250,
          height: 120,
          background: COL.paper,
          border: `2px solid ${COL.ink}`,
          boxShadow: `0 ${10 - 8 * down}px 0 ${COL.ink}`,
          transform: `translateY(${8 * down}px)`,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "flex-end",
          padding: 16,
          fontFamily: MONO,
          fontWeight: 600,
          fontSize: 24,
          letterSpacing: "0.12em",
          color: COL.ink,
        }}
      >
        &#9003; DELETE
      </div>
      <div
        style={{
          marginTop: 26,
          fontFamily: MONO,
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: "0.16em",
          color: COL.alarm,
          opacity: seen ? 1 : 0,
        }}
      >
        BLOCKED.
      </div>
    </div>
  );
};
