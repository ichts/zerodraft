// Deterministic human-rhythm typing script for the landing demo.
// Seeded LCG, no DOM and no randomness at read time: demo.js replays the
// events, and the qa specs import the same module to seek exact fake-clock
// times. The lines are D-143's: the four Astra wrote and the captain approved
// on 2026-12-29, two to-dos and what the second one was hiding, with one
// mistyped word added. The typist mistypes "dad", tries Backspace
// once - the "deny" event: nothing is deleted, the sheet shakes and a red
// hairline flashes - and answers it the way the room teaches (D-142): a new
// line, the word again, the mistyped line left where it fell. The pauses
// grow as the lines stop being a list. The last sentence breaks in two, the
// way a thought does on this sheet, so its closing line stays one row on a
// phone and the silence warning plays under it.
// Every event only ever appends: the demo is forward-only like the room.
export var LINES = [
  "buy milk",
  "call dda",
  "call dad",
  "i keep putting that one off",
  "i think i'm waiting for him",
  "to call first"
];

export function buildTimeline() {
  var seed = 7;
  function rnd() { seed = seed * 48271 % 2147483647; return (seed - 1) / 2147483646; }
  function span(base, spread) { return Math.round(base + rnd() * spread); }
  var t = 500; // eyes on the page before the first key
  var events = [], dn = 0, cur = "";
  function push(kind) { events.push({ t: t, kind: kind, cur: cur, dn: dn }); }
  function type(text) {
    for (var i = 0; i < text.length; i++) {
      var wait = span(45, 40);
      if (i > 0 && text[i - 1] === " ") wait += span(30, 45);
      if (i > 0 && /[.,]/.test(text[i - 1])) wait += span(220, 140);
      if (i > 0 && text[i - 1] === " " && rnd() < 0.15) wait += span(200, 220);
      t += wait; cur += text[i]; push("type");
    }
  }
  function beat(base, spread) { t += Math.round(base + rnd() * spread); }
  function newline(pause) { beat(pause, 120); dn += 1; cur = ""; push("line"); }

  type(LINES[0]);
  newline(650);
  type(LINES[1]);
  beat(380, 80); // notice the typo
  push("deny"); // tries Backspace: blocked, nothing changes
  beat(900, 100); // the refusal holds
  newline(250); // then a new line, not a repair
  type(LINES[2]);
  newline(1300); // the list is done; what comes next takes longer
  type(LINES[3]);
  newline(1700);
  type(LINES[4]);
  newline(500);
  type(LINES[5]);
  return { events: events, typeEnd: t };
}

export var TIMELINE = buildTimeline();
