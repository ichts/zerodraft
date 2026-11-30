import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COL, MONO, SERIF, clamp } from "./common";

const words = "Okay starting over the thing I keep putting off is the email to my old team I am not angry anymore just tired of pretending the project went well It did not and I stayed quiet because quiet felt safe So here it is badly thank you I am sorry and I miss building things with you".split(" ");
const lines = [words.slice(0, 13), words.slice(13, 27), words.slice(27, 40), words.slice(40)];
const paper: React.CSSProperties = { position: "absolute", inset: 25, background: COL.paper, boxShadow: "0 22px 75px rgba(45,36,22,.16)", overflow: "hidden" };
const copy: React.CSSProperties = { position: "absolute", left: 200, right: 200, top: 270, height: 480, display: "flex", flexDirection: "column", justifyContent: "center", textAlign: "center", fontFamily: SERIF, fontSize: 36, lineHeight: 1.6, color: COL.ink };
const report: React.CSSProperties = { position: "absolute", bottom: 70, left: 75, fontFamily: MONO, fontSize: 23, letterSpacing: ".08em", color: COL.mute };
const chrome: React.CSSProperties = { position: "absolute", top: 72, right: 80, fontFamily: MONO, fontSize: 26, color: COL.mute };
const Paragraph: React.FC<{ remaining: number }> = ({ remaining }) => {
  let index = 0;
  return <div style={copy}>{lines.map((line, j) => <div key={j} style={{ minHeight: 58 }}>{line.map((word) => {
    const visible = index++ < remaining;
    return <span key={`${j}-${index}`} style={{ visibility: visible ? "visible" : "hidden" }}>{word} </span>;
  })}</div>)}</div>;
};

export const WipeOption: React.FC<{ option: "A-prime" | "D" }> = ({ option }) => {
  const f = useCurrentFrame();
  const erased = Math.floor(interpolate(f, [25, 156], [0, words.length], clamp));
  const crushing = interpolate(f, [44, 102], [0, 1], clamp);
  const thrown = interpolate(f, [155, 194], [0, 1], clamp);
  const reveal = option === "A-prime" ? f >= 157 : f >= 195;
  const scale = 1 - .80 * crushing;
  const travel = thrown * 1550;
  return <AbsoluteFill style={{ background: COL.wall }}>
    {option === "D" && <div style={paper}><div style={chrome}>0:00</div>{reveal && <div style={report}>DRAFT WIPED</div>}</div>}
    {(option === "A-prime" || f < 100) && <div style={option === "A-prime" ? paper : { ...paper, transformOrigin: "50% 50%", transform: `perspective(1000px) rotateX(${crushing * 45}deg) rotateY(${crushing * 35}deg) rotateZ(${crushing * 35}deg) scale(${scale})`, borderRadius: `${crushing * 38}% ${crushing * 26}% ${crushing * 44}% ${crushing * 30}%`, clipPath: `polygon(${crushing * 14}% ${crushing * 16}%, ${100 - crushing * 20}% ${crushing * 5}%, ${100 - crushing * 8}% ${100 - crushing * 23}%, ${crushing * 5}% ${100 - crushing * 12}%)`, boxShadow: `0 ${22 + crushing * 70}px ${75 + crushing * 60}px rgba(45,36,22,.3)` }}>
      <div style={chrome}>0:00</div>
      <Paragraph remaining={option === "A-prime" ? words.length - erased : words.length} />
      {option === "D" && crushing > 0 && <svg viewBox="0 0 1870 1030" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: crushing * .85 }}>
        <path d="M 0 0 L 820 350 L 130 850 M 1870 0 L 1090 340 L 1710 950 M 0 1030 L 960 610 L 1870 1030 M 820 350 L 960 610 L 1090 340" fill="none" stroke="#b7ac96" strokeWidth="7" />
        <path d="M 0 0 L 820 350 L 130 850 Z M 1870 0 L 1090 340 L 1710 950 Z M 0 1030 L 960 610 L 1870 1030 Z" fill="#a79a87" fillOpacity={crushing * .24} />
      </svg>}
      {option === "A-prime" && reveal && <div style={report}>DRAFT WIPED</div>}
    </div>}
    {option === "D" && f >= 100 && f < 195 && <svg viewBox="0 0 360 340" style={{ position: "absolute", width: 360, height: 340, left: 780, top: 370, overflow: "visible", filter: "drop-shadow(10px 28px 22px rgba(45,36,22,.36))", transform: `perspective(900px) translate(${travel}px, ${-240 * thrown}px) rotateY(${35 + thrown * 440}deg) rotateZ(${(f - 100) * 2.4}deg) scale(${1 - .55 * thrown})` }}>
      <path d="M51 85 L106 34 L177 48 L246 20 L310 68 L335 155 L310 231 L267 295 L167 322 L87 286 L26 220 L17 139 Z" fill={COL.paper} stroke="#c2b8a6" strokeWidth="5" />
      <path d="M51 85 L181 129 L106 34 M181 129 L246 20 L310 68 L214 186 L335 155 M181 129 L87 286 L26 220 M214 186 L267 295 L167 322 L181 129 M214 186 L310 231" fill="none" stroke="#9c907e" strokeWidth="5" />
      <path d="M51 85 L181 129 L26 220 Z M181 129 L246 20 L310 68 L214 186 Z M214 186 L267 295 L167 322 Z" fill="#8e8070" fillOpacity=".23" />
      <path d="M87 286 L181 129 L167 322 M310 68 L214 186 L335 155" fill="none" stroke="#fffdf5" strokeWidth="9" strokeOpacity=".75" />
      <text x="119" y="219" fontFamily={SERIF} fontSize="23" fill={COL.ink} transform="rotate(-18 119 219)">I keep</text>
    </svg>}
  </AbsoluteFill>;
};
