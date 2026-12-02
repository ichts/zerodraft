package room

import (
	"image"
	"math"
	"testing"
	"time"

	"github.com/egoist/mygo/ui"

	"github.com/ichts/zerodraft/apps/windows/session"
	"github.com/ichts/zerodraft/apps/windows/tokens"
)

func TestReturnRestartsTheStoppedRoom(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("hello")
	g.tt.Advance(9 * time.Second)
	if g.r.Engine().Phase != session.Failure {
		t.Fatalf("want failure, got %v", g.r.Engine().Phase)
	}
	g.tt.Key(0, ui.KeyEnter)
	g.tt.Advance(50 * time.Millisecond)
	if g.r.Engine().Phase != session.Writing || g.r.Engine().HasStarted() || g.r.Editor().Text() != "" {
		t.Fatalf("Return must open a fresh, unstarted room: phase %v started %v text %q", g.r.Engine().Phase, g.r.Engine().HasStarted(), g.r.Editor().Text())
	}
}

func TestTypingAfterTheWipeStartsAFreshSessionWithOnlyTheNewText(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("old draft")
	g.tt.Advance(9 * time.Second)
	g.tt.Type("n")
	if got := g.r.Editor().Text(); got != "n" || g.r.Engine().Phase != session.Writing {
		t.Fatalf("text %q phase %v", got, g.r.Engine().Phase)
	}
}

func TestExitNeedsTwoActsInsideTwoSeconds(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("hi")
	g.tt.Key(0, ui.KeyEscape)
	if g.quit {
		t.Fatal("one Esc must only arm the confirmation")
	}
	g.tt.Advance(2500 * time.Millisecond)
	g.tt.Key(0, ui.KeyEscape) // the window expired: this arms again
	if g.quit {
		t.Fatal("an Esc after the window must not leave")
	}
	g.tt.Advance(500 * time.Millisecond)
	g.tt.Key(0, ui.KeyEscape)
	if !g.quit {
		t.Fatal("the second Esc inside the window must leave")
	}
}

// keptRig reaches the kept screen, where no editor holds the keyboard, so Tab walks the buttons.
func keptRig(t *testing.T) *rig {
	g := newRig(t, 1040, 720)
	for i := 0; i < 15; i++ {
		g.tt.Type("A few more words in the draft. ")
		g.tt.Advance(4 * time.Second)
	}
	g.tt.Advance(20 * time.Second)
	if g.r.Engine().Phase != session.Success {
		t.Fatalf("want success, got %v", g.r.Engine().Phase)
	}
	return g
}

// tabToExit walks the focus ring until Exit itself, not only its container, holds it.
func tabToExit(t *testing.T, g *rig) {
	for i := 0; i < 6; i++ {
		g.tt.Key(0, ui.KeyTab)
		g.tt.Frame()
		if g.tt.Focused("Exit") && !g.tt.Focused("Copy text") && !g.tt.Focused("Begin again") {
			return
		}
	}
	t.Fatal("Tab never reached Exit")
}

func TestExitIsAnAccessibleButtonThatSharesEscConfirmation(t *testing.T) {
	g := newRig(t, 1040, 720)
	g.tt.Type("private draft")
	rect, ok := g.tt.Find("Exit")
	if !ok || rect.H < 44 {
		t.Fatalf("Exit must be an accessible button at least 44 DIP tall: %v %v", rect, ok)
	}
	if err := g.tt.Click("Exit"); err != nil {
		t.Fatal(err)
	}
	g.tt.Frame()
	if g.quit || g.r.exitHintOff.IsZero() {
		t.Fatal("one click only arms the exit")
	}
	g.tt.Key(0, ui.KeyEscape)
	if !g.quit {
		t.Fatal("click then Esc must leave")
	}
}

func TestTabNeverTakesTheDraftsKeyboardWhileWriting(t *testing.T) {
	g := newRig(t, 1040, 720)
	g.tt.Type("a")
	g.tt.Key(0, ui.KeyTab)
	g.tt.Type("b")
	if g.r.Editor().Text() != "ab" {
		t.Fatalf("a stray Tab must not move the keyboard off the draft: %q", g.r.Editor().Text())
	}
}

func TestExitKeyboardActivationOnTheKeptScreen(t *testing.T) {
	g := keptRig(t)
	tabToExit(t, g)
	g.tt.Key(0, ui.KeySpace)
	g.tt.Frame()
	if g.quit || g.r.exitHintOff.IsZero() {
		t.Fatal("Space on Exit must arm the same confirmation as Esc")
	}
	g.tt.Key(0, ui.KeyEscape)
	if !g.quit {
		t.Fatal("Esc must confirm a button-armed exit")
	}
}

func TestExitHoverAndFocusChangePixelsWithoutMovingTheTarget(t *testing.T) {
	g := keptRig(t)
	rect, ok := g.tt.Find("Exit")
	if !ok {
		t.Fatal("Exit button missing")
	}
	before := g.tt.Image()
	g.tt.Move(rect.X+rect.W/2, rect.Y+rect.H/2)
	g.tt.Frame()
	hover := g.tt.Image()
	changed := false
	for y := int(rect.Y); y < int(rect.Y+rect.H); y++ {
		for x := int(rect.X); x < int(rect.X+rect.W); x++ {
			changed = changed || before.At(x, y) != hover.At(x, y)
		}
	}
	if !changed {
		t.Fatal("hover must tint the label from quiet to ink")
	}
	g.tt.Move(0, 0)
	g.tt.Frame()
	before = g.tt.Image()
	tabToExit(t, g)
	focused := g.tt.Image()
	changed = false
	for y := int(rect.Y) - 5; y < int(rect.Y+rect.H)+5; y++ {
		for x := int(rect.X) - 5; x < int(rect.X+rect.W)+5; x++ {
			changed = changed || before.At(x, y) != focused.At(x, y)
		}
	}
	if !changed {
		t.Fatal("keyboard focus must draw an ink ring on Exit")
	}
	if after, _ := g.tt.Find("Exit"); after != rect {
		t.Fatal("hover and focus must not move the target")
	}
}

func TestTypingDismissesTheExitConfirmation(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("hi")
	g.tt.Key(0, ui.KeyEscape)
	g.tt.Type("x")
	g.tt.Key(0, ui.KeyEscape)
	if g.quit {
		t.Fatal("typing between the two Esc presses must disarm the exit")
	}
}

func TestFirstInputStartsTheClockAndNothingElseDoes(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Advance(30 * time.Second)
	if g.r.Engine().HasStarted() || g.r.Engine().Phase != session.Writing {
		t.Fatalf("the empty room must wait forever: started %v phase %v", g.r.Engine().HasStarted(), g.r.Engine().Phase)
	}
	g.tt.Type("a")
	if !g.r.Engine().HasStarted() {
		t.Fatal("the first input starts the clock")
	}
}

func TestPasteCutUndoSelectAllAreRefused(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("kept")
	for _, c := range []string{"paste", "cut", "undo", "redo", "selectAll", "delete"} {
		g.tt.Command(c)
	}
	for _, k := range []ui.Key{ui.KeyZ, ui.KeyY, ui.KeyV, ui.KeyX, ui.KeyA} {
		g.tt.Key(ui.Cmd, k)
	}
	if g.r.Editor().Text() != "kept" {
		t.Fatalf("draft changed: %q", g.r.Editor().Text())
	}
}

func TestPointerNeverMovesTheCaretOrEditsTheDraft(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("hello world")
	g.tt.ClickAt(300, 250)
	g.tt.Type("!")
	if g.r.Editor().Text() != "hello world!" {
		t.Fatalf("text %q", g.r.Editor().Text())
	}
}

func TestWashRampsOverTheThreeSecondsBeforeTheWipe(t *testing.T) {
	for _, c := range []struct {
		idle float64
		want float32
	}{{0, 0}, {4.999, 0}, {5, 0}, {6.5, 0.5}, {8, 1}, {9, 1}} {
		if got := WashFraction(c.idle, 8, false); math.Abs(float64(got-c.want)) > 1e-5 {
			t.Errorf("idle %.3f: %v want %v", c.idle, got, c.want)
		}
	}
	if WashFraction(5, 8, true) != 1 {
		t.Error("reduced motion paints the wash at once")
	}
}

func TestFailureCompositionKeepsTheLockedRatios(t *testing.T) {
	for _, w := range []float32{980, 1040, 760} {
		f := FailureFor(w)
		base := f.Base
		if base < 32 || base > 48 {
			t.Fatalf("base %v out of 32..48 at %v", base, w)
		}
		if math.Abs(float64(f.HeadlineGap/base-9.0/48)) > 1e-4 || math.Abs(float64(f.PillGap/base-24.0/48)) > 1e-4 ||
			math.Abs(float64(f.PillSide/base-20.0/48)) > 1e-4 || math.Abs(float64(f.NoteSize/base-15.0/48)) > 1e-4 {
			t.Errorf("ratios drifted at %v: %+v", w, f)
		}
		// the group's midpoint is on the 33% anchor
		top, h := f.GroupTop(656, base*1.1)
		if mid := float64(top + h/2); math.Abs(mid-0.33*656) > 1.5 {
			t.Errorf("midpoint %.1f vs %.1f", mid, 0.33*656)
		}
	}
	if FailureFor(980).Base != 48 {
		t.Errorf("at the minimum window the base is 48")
	}
}

func TestHistorySteps(t *testing.T) {
	for d, want := range map[int]float32{0: 1, 1: 0.26, 2: 0.084, 3: -1} {
		if got := HistoryAlpha(d, false); got != want {
			t.Errorf("light distance %d: %v want %v", d, got, want)
		}
	}
	for d, want := range map[int]float32{1: 0.172, 2: 0.061, 3: -1} {
		if got := HistoryAlpha(d, true); got != want {
			t.Errorf("dark distance %d: %v want %v", d, got, want)
		}
	}
}

// Q-03: the empty caret sits on the measure centre, the first glyph is drawn at it, and the line does not move.
func TestEmptyCaretAndFirstGlyphShareTheInsertionColumn(t *testing.T) {
	g := newRig(t, 1040, 620)
	darkCols := func(rowLo, rowHi int) (lo, hi int) {
		img := g.tt.Image()
		lo, hi = 1<<30, -1
		for y := rowLo; y < rowHi; y++ {
			for x := 40; x < img.Bounds().Dx()-40; x++ {
				c := img.RGBAAt(x, y)
				if int(c.R) < 100 && int(c.G) < 100 && int(c.B) < 100 { // ink #45433d against the #fcfcfa sheet (D-130)
					lo, hi = min(lo, x), max(hi, x)
				}
			}
		}
		return
	}
	pr := PaperRect(1040, 620)
	anchor := int(pr.Y + AnchorY(pr.H))
	var cl, ch int
	for i := 0; i < 4 && ch < 0 || i == 0; i++ { // find a frame with the caret on (it blinks)
		g.tt.Advance(265 * time.Millisecond)
		cl, ch = darkCols(anchor-20, anchor+20)
		if ch >= 0 {
			break
		}
	}
	if ch < 0 {
		t.Fatal("no caret drawn on the empty writing line")
	}
	caretX := float64(cl+ch) / 2
	if math.Abs(caretX-float64(pr.X+pr.W/2)) > 1.5 {
		t.Fatalf("empty caret at x=%.1f, sheet centre %.1f", caretX, pr.X+pr.W/2)
	}
	g.tt.Type("a")
	g.tt.Advance(20 * time.Millisecond)
	gl, gh := darkCols(anchor-20, anchor+20)
	if gh < 0 {
		t.Fatal("first glyph not drawn")
	}
	if math.Abs(float64(gl+gh)/2-caretX) > 6 {
		t.Fatalf("first glyph centre %.1f, empty caret %.1f", float64(gl+gh)/2, caretX)
	}
}

func TestEscapeWorksOnTheKeptSheetAndTheStoppedSheet(t *testing.T) {
	g := newRig(t, 1040, 620)
	for i := 0; i < 15; i++ {
		g.tt.Type("A few more words in the draft. ")
		g.tt.Advance(4 * time.Second)
	}
	g.tt.Advance(20 * time.Second)
	if g.r.Engine().Phase != session.Success {
		t.Fatalf("phase %v", g.r.Engine().Phase)
	}
	g.tt.Key(0, ui.KeyEscape)
	if g.quit {
		t.Fatal("a single Esc on the kept sheet must only arm the exit")
	}
	g.tt.Advance(300 * time.Millisecond)
	g.tt.Key(0, ui.KeyEscape)
	if !g.quit {
		t.Fatal("two Esc presses on the kept sheet must leave the room")
	}
	// Return does not restart from the kept sheet; the stopped sheet takes Esc and Return
	g2 := newRig(t, 1040, 620)
	g2.tt.Type("x")
	g2.tt.Advance(9 * time.Second)
	g2.tt.Key(0, ui.KeyEscape)
	if g2.quit {
		t.Fatal("a single Esc on the stopped sheet must only arm the exit")
	}
	g2.tt.Advance(300 * time.Millisecond)
	g2.tt.Key(0, ui.KeyEscape)
	if !g2.quit {
		t.Fatal("two Esc presses on the stopped sheet must leave the room")
	}
}

// Q-10: completed lines do not move when the current line grows; only a new line shifts them, by one pitch.
func TestHistoryDoesNotMoveWhileTheCurrentLineGrows(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("first line of the draft that is long enough to wrap around the measure of the sheet and on")
	g.tt.Advance(400 * time.Millisecond) // the one-pitch shift has settled
	y0 := g.r.oy
	g.tt.Type(" a few")
	g.tt.Advance(300 * time.Millisecond)
	g.tt.Type(" more words")
	g.tt.Advance(300 * time.Millisecond)
	if g.r.oy != y0 {
		t.Fatalf("history moved while typing on the same line: %.2f -> %.2f", y0, g.r.oy)
	}
	g.tt.Type(" and enough extra words to push the draft onto a third line")
	g.tt.Advance(400 * time.Millisecond)
	pitch := float32(g.r.cfg.FontSize * 1.6)
	if d := y0 - g.r.oy; math.Abs(float64(d-pitch)) > 0.6 {
		t.Fatalf("a new line must shift the history by exactly one pitch (%.1f), got %.2f", pitch, d)
	}
}

// D-100 (moving D-077's notice): the first refused delete of a session says the rule once under the live line for two
// seconds, then fades; later refusals, paste, cut and undo only shake; a new session earns it again.
func TestFirstRefusedDeleteNamesTheRuleOncePerSession(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("private draft")
	g.tt.Advance(50 * time.Millisecond)
	g.tt.Command("paste")
	g.tt.Command("cut")
	g.tt.Key(ui.Cmd, ui.KeyZ)
	g.tt.Advance(50 * time.Millisecond)
	if !g.r.noticeUntil.IsZero() || !g.r.Engine().RefusalNoticeAt.IsZero() {
		t.Fatal("paste, cut and undo only shake: they must not earn the notice")
	}
	g.tt.Key(0, ui.KeyBackspace)
	g.tt.Advance(50 * time.Millisecond)
	until := g.r.noticeUntil
	if until.IsZero() {
		t.Fatal("the first refused delete must show the notice")
	}
	if d := until.Sub(g.r.Engine().RefusalNoticeAt); d != 2*time.Second {
		t.Fatalf("the notice holds %v, want 2s", d)
	}
	g.tt.Key(0, ui.KeyDelete)
	g.tt.Advance(1500 * time.Millisecond)
	if !g.r.noticeUntil.Equal(until) {
		t.Fatal("a second refusal inside the window must not restart the notice")
	}
	g.tt.Type(" ")
	g.tt.Advance(700 * time.Millisecond) // 2.25 s after the refusal: held 2 s, 0.2 s fade done
	if !g.r.noticeUntil.IsZero() {
		t.Fatal("the note must be gone after the hold and the fade")
	}
	g.tt.Key(0, ui.KeyBackspace)
	g.tt.Advance(50 * time.Millisecond)
	if !g.r.noticeUntil.IsZero() {
		t.Fatal("a later refusal in the same session shows nothing")
	}
}

// diffBox is the bounding box of the pixels that differ between two frames below row y0.
func diffBox(a, b image.Image, y0 int) (minX, minY, maxX, maxY int, any bool) {
	r := a.Bounds()
	minX, minY, maxX, maxY = r.Max.X, r.Max.Y, -1, -1
	for y := max(y0, r.Min.Y); y < r.Max.Y; y++ {
		for x := r.Min.X; x < r.Max.X; x++ {
			if a.At(x, y) != b.At(x, y) {
				minX, minY, maxX, maxY, any = min(minX, x), min(minY, y), max(maxX, x), max(maxY, y), true
			}
		}
	}
	return
}

// The note's place is measured from pixels: centred on the sheet, under the live line's baseline (never over the
// line), clear of the footer, and nothing else on the sheet changes while it shows or after it goes.
func TestRefusalNoteSitsCentredUnderTheLiveLineAndMovesNothing(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("private draft")
	g.tt.Advance(600 * time.Millisecond)
	g.tt.Frame()
	before := g.tt.Image()
	g.tt.Key(0, ui.KeyBackspace)
	g.tt.Advance(300 * time.Millisecond) // the 200 ms shake is over, the note holds
	g.tt.Frame()
	during := g.tt.Image()

	pr := PaperRect(1040, 620)
	baseline := int(pr.Y + AnchorY(pr.H) + g.r.writingFont().Size*tokens.LineHeight/2)
	// rows from the descenders down: the caret blinks above them
	x0, y0, x1, y1, shown := diffBox(before, during, baseline+8)
	if !shown {
		t.Fatal("the note must be drawn under the live line")
	}
	if mid := float32(x0+x1) / 2; math.Abs(float64(mid-(pr.X+pr.W/2))) > 2 {
		t.Fatalf("the note's ink is centred at %.1f, the sheet's centre is %.1f", mid, pr.X+pr.W/2)
	}
	if y0 < baseline+16 || y0 > baseline+tokens.RefusalNoticeBelow {
		t.Fatalf("the note's ink top is %d px under the live baseline, want 16 to %v (just beneath, never over the line)", y0-baseline, tokens.RefusalNoticeBelow)
	}
	if foot := int(pr.Y + pr.H - 16 - tokens.FooterHeight); y1 >= foot {
		t.Fatalf("the note's ink reaches %d, the footer row starts at %d", y1, foot)
	}
	if _, _, _, _, moved := diffBox(before, during, int(pr.Y+pr.H)-16-int(tokens.FooterHeight)); moved {
		t.Fatal("the footer (Esc to exit, the count) must not change while the note shows")
	}

	g.tt.Advance(2 * time.Second)
	g.tt.Frame()
	if _, _, _, _, left := diffBox(before, g.tt.Image(), baseline+8); left {
		t.Fatal("nothing may be left under the line after the note is gone")
	}
}

// The warning numeral owns the space under the line: a delete refused during it only shakes and the note waits.
func TestTheWarningOwnsTheSpaceSoTheNoticeWaits(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("draft")
	g.tt.Advance(5500 * time.Millisecond)
	if g.r.Engine().Phase != session.Danger {
		t.Fatalf("phase %v, want the warning", g.r.Engine().Phase)
	}
	g.tt.Key(0, ui.KeyBackspace)
	if !g.r.noticeUntil.IsZero() || !g.r.Engine().RefusalNoticeAt.IsZero() {
		t.Fatal("no note over the warning numeral, and it must not be spent")
	}
	g.tt.Type("x")
	g.tt.Key(0, ui.KeyBackspace)
	if g.r.noticeUntil.IsZero() {
		t.Fatal("the waiting note must show on the next refused delete")
	}
}

// An armed exit confirmation keeps its footer slot and no longer blocks the note, which lives under the line.
func TestAnArmedExitKeepsItsFooterSlotAndDoesNotBlockTheNotice(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("draft")
	g.tt.Key(0, ui.KeyEscape)
	g.tt.Key(0, ui.KeyBackspace)
	if g.r.noticeUntil.IsZero() || g.r.exitHintOff.IsZero() {
		t.Fatal("the note shows while the exit confirmation holds its own slot")
	}
}

func TestANewSessionEarnsTheNoticeAgain(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("draft")
	g.tt.Key(0, ui.KeyBackspace)
	g.tt.Advance(9 * time.Second) // the wipe ends the session and takes its notice
	if !g.r.noticeUntil.IsZero() {
		t.Fatal("a session that ends takes its notice with it")
	}
	g.tt.Type("again")
	g.tt.Key(0, ui.KeyBackspace)
	if g.r.noticeUntil.IsZero() {
		t.Fatal("the new session's first refused delete says it again")
	}
}

// D-088 and D-092: every visual row of one line carries one colour, the steps count lines ended by Return from the
// end, and a full stop never moves one.
func TestHistorySpansColourWholeLines(t *testing.T) {
	g := newRig(t, 1040, 620)
	text := "First line is long and wraps. Still the first line.\nSecond line is long too.\nThird one. Same line.\nFourth is live"
	spans := g.r.historySpans(text, false)
	var got []float32
	for _, s := range spans {
		got = append(got, float32(s.Color.A)/255)
	}
	want := []float32{0, 0.084, 0.26, 1} // gone, two back, one back, live (alpha of the ink, 255 for the live line)
	if len(got) != len(want) {
		t.Fatalf("%d spans, want %d: %v", len(got), len(want), spans)
	}
	for i := range want {
		if math.Abs(float64(got[i]-want[i])) > 0.005 {
			t.Errorf("span %d alpha %.3f want %.3f", i, got[i], want[i])
		}
	}
}

// D-092: Return starts the dissolve of the line just written; it lands on .26 after 320 ms, then .084 on the next Return (D-130).
func TestReturnStartsTheHistoryDissolve(t *testing.T) {
	g := newRig(t, 1040, 620)
	t0 := time.Unix(1000, 0)
	at := func(ms int) time.Time { return t0.Add(time.Duration(ms) * time.Millisecond) }
	alphas := func(text string, ms int) []float32 { a, _ := g.r.historyAlphas(text, false, at(ms)); return a }
	near := func(got, want float32) bool { return math.Abs(float64(got-want)) < 0.005 }

	if a := alphas("First line", 0); len(a) != 1 || a[0] != 1 {
		t.Fatalf("the live line is full ink: %v", a)
	}
	a, moving := g.r.historyAlphas("First line\n", false, at(10))
	if !moving || a[0] < 0.99 {
		t.Fatalf("Return starts the dissolve from full ink: %v moving=%v", a, moving)
	}
	if a = alphas("First line\n", 170); a[0] > 0.9 || a[0] < 0.3 {
		t.Fatalf("half way the line is between ink and its step: %v", a)
	}
	if a = alphas("First line\n", 400); !near(a[0], 0.26) {
		t.Fatalf("the dissolve lands on one back: %v", a)
	}
	if _, moving = g.r.historyAlphas("First line\n", false, at(500)); moving {
		t.Fatal("a settled history asks for no more frames")
	}
	if a = alphas("First line\nSecond line", 600); !near(a[0], 0.26) || a[1] < 0.99 {
		t.Fatalf("typing on the new line moves nothing above it: %v", a)
	}
	text := "First line\nSecond line\n"
	if a = alphas(text, 610); a[0] < 0.2 || a[1] < 0.99 {
		t.Fatalf("Return starts both dissolves from where the lines are: %v", a)
	}
	if a = alphas(text, 1000); !near(a[0], 0.084) || !near(a[1], 0.26) {
		t.Fatalf("every Return line gets exactly its step, 1 / .26 / .084: %v", a)
	}
	if a = alphas("a\nb\nc\nd\ne", 5000); !near(a[4], 1) {
		t.Fatalf("a rebuilt draft is drawn at its steps at once: %v", a)
	}
}

func TestKeptSheetHasTheCaptionAndNoCornerCount(t *testing.T) {
	g := newRig(t, 1040, 720)
	for i := 0; i < 15; i++ {
		g.tt.Type("A few more words in the draft. ")
		g.tt.Advance(4 * time.Second)
	}
	g.tt.Advance(20 * time.Second)
	if g.r.Engine().Phase != session.Success {
		t.Fatalf("phase %v", g.r.Engine().Phase)
	}
	if g.r.cornerLabel(false, true) != "" || g.r.cornerLabel(false, false) == "" {
		t.Fatal("the corner count is silent on the kept sheet only")
	}
	k := g.r.keptGeo(1040, 720)
	// the Mac's kept block in Allo (SessionKeptView frames at 1040 x 720, D-125): heading box y=104 (59 tall), receipt
	// box 175, actions 221..269, caption box 281, the draft area from 331; each 13 pt label box is 26 tall
	bottom := k.copyRect.Y + k.copyRect.H
	if bottom != 269 || k.copyRect.Y != 221 {
		t.Fatalf("action row %.1f..%.1f, the Mac's is 221..269", k.copyRect.Y, bottom)
	}
	if k.area.Y != 331 {
		t.Fatalf("the draft area starts at %.1f, the Mac's at 331 (caption box 281 + 26 + 24)", k.area.Y)
	}
	if k.hy != 104 {
		t.Fatalf("heading box top %.1f, the Mac's is 104", k.hy)
	}
}

// D-076 item 2: the writing line holds the anchor for every draft length - the live line's box sits where the Mac's does
// (baseline half a pitch under the 33 percent anchor) for an empty draft, a short one and one that has scrolled.
func TestWritingLineHoldsTheAnchorForEveryDraftLength(t *testing.T) {
	var want float32
	for i, text := range []string{"", "short", "a draft long enough to wrap around the measure of the sheet and onto a second and a third row so that the history has scrolled, and more to be sure it has"} {
		g := newRig(t, 1040, 720)
		g.tt.Type(text)
		g.tt.Advance(400 * time.Millisecond) // the one-pitch shift has settled
		font := g.r.writingFont()
		pitch := font.Size * 1.6
		got := g.r.oy + g.r.scrollTgt*pitch + g.r.writingBaseline(font, pitch) // the live line's baseline, element coordinates
		if i == 0 {
			want = got
		}
		if math.Abs(float64(got-want)) > 0.01 {
			t.Fatalf("draft %d: live baseline %.2f, empty draft %.2f", i, got, want)
		}
	}
	if pr := PaperRect(1040, 720); math.Abs(float64(want-(pr.Y+AnchorY(pr.H)+44.8/2))) > 0.01 {
		t.Fatalf("baseline %.2f is not half a pitch under the anchor %.2f", want, pr.Y+AnchorY(pr.H))
	}
}

// The window's close (Alt+F4, the title bar's X) asks twice while a draft is live, as the Mac's close does (D-118):
// the first close is refused and arms the same confirmation as Esc, a second inside the window lets it close.
// Nothing asks before the first input or once the session has ended.
func TestClosingTheWindowAsksTwiceWhileADraftIsLive(t *testing.T) {
	g := newRig(t, 1040, 620)
	if !g.r.ConfirmClose() {
		t.Fatal("an empty room must close at once")
	}
	g.tt.Type("a live draft")
	if g.r.ConfirmClose() {
		t.Fatal("the first close must only arm the confirmation")
	}
	if g.r.Editor().Text() != "a live draft" || g.quit {
		t.Fatalf("the first close changed the room: text %q quit %v", g.r.Editor().Text(), g.quit)
	}
	g.tt.Advance(500 * time.Millisecond)
	if !g.r.ConfirmClose() {
		t.Fatal("a second close inside the window must close")
	}
	// Esc and close share one confirmation: a close arms it, and Esc inside the window leaves.
	g2 := newRig(t, 1040, 620)
	g2.tt.Type("another draft")
	g2.r.ConfirmClose()
	g2.tt.Key(0, ui.KeyEscape)
	if !g2.quit {
		t.Fatal("an Esc after an armed close must leave")
	}
	g.tt.Advance(9 * time.Second)
	if g.r.Engine().Phase != session.Failure || !g.r.ConfirmClose() {
		t.Fatalf("a stopped room must close at once: phase %v", g.r.Engine().Phase)
	}
}

// The kept screen answers Ctrl+C with the whole draft, as the Mac's Cmd+C does (Q-35, D-082), and a copy the clipboard
// did not take says so instead of claiming Copied.
func TestCtrlCCopiesTheKeptDraftAndAFailedCopySaysSo(t *testing.T) {
	g := keptRig(t)
	g.tt.Key(ui.Cmd, ui.KeyC)
	if len(g.copied) != 1 || g.copied[0] != g.r.Engine().Text || g.r.copyLabel != tokens.StrCopied {
		t.Fatalf("Ctrl+C on the kept screen: copied %d times, label %q", len(g.copied), g.r.copyLabel)
	}
	g.copyOK = false
	g.tt.Key(ui.Cmd, ui.KeyC)
	if g.r.copyLabel != tokens.StrCopyRetry {
		t.Fatalf("a failed copy must say %q, got %q", tokens.StrCopyRetry, g.r.copyLabel)
	}
}

// D-124: the armed exit confirmation is ink, not red, on both papers. The footer row is read off the frame.
func TestTheArmedExitConfirmationIsInk(t *testing.T) {
	g := newRig(t, 1040, 620)
	g.tt.Type("a draft")
	g.tt.Key(0, ui.KeyEscape)
	g.tt.Frame()
	img := g.tt.Image()
	b := img.Bounds()
	red := Color(tokens.PaperDanger, false)
	reds := 0
	for y := b.Max.Y - 60; y < b.Max.Y-20; y++ {
		for x := b.Min.X + 40; x < b.Min.X+500; x++ {
			c := img.At(x, y)
			r8, g8, b8, _ := c.RGBA()
			if math.Abs(float64(r8>>8)-float64(red.R)) < 30 && math.Abs(float64(g8>>8)-float64(red.G)) < 30 && math.Abs(float64(b8>>8)-float64(red.B)) < 30 {
				reds++
			}
		}
	}
	if reds > 0 {
		t.Fatalf("the exit confirmation draws %d red pixels; it is ink (D-124)", reds)
	}
}

// D-136: the confirmation says what leaving loses. Nothing before the first word and nothing after the wipe; the
// draft while it lives and on the kept screen. The second act stays in every case, against a slip.
func TestExitConfirmationSaysWhatLeavingLoses(t *testing.T) {
	armed := func(g *rig) string {
		g.tt.Key(0, ui.KeyEscape)
		g.tt.Frame()
		if g.quit {
			t.Fatal("one Esc must only arm the confirmation")
		}
		last := g.r.exitHint() // the sentence the footer paints while armed
		g.tt.Advance(2500 * time.Millisecond)
		g.tt.Frame()
		return last
	}
	g := newRig(t, 1040, 620)
	if got := armed(g); got != tokens.StrExitHintNothing {
		t.Fatalf("empty room: %q", got)
	}
	g.tt.Type("hi")
	if got := armed(g); got != tokens.StrExitHint {
		t.Fatalf("live draft: %q", got)
	}
	g.tt.Advance(9 * time.Second)
	g.tt.Frame()
	if g.r.Engine().Phase != session.Failure {
		t.Fatalf("want failure, got %v", g.r.Engine().Phase)
	}
	if got := armed(g); got != tokens.StrExitHintNothing {
		t.Fatalf("wiped room: %q", got)
	}
	// armed a moment before the wipe: the footer turns to the short sentence when the draft goes
	g2 := newRig(t, 1040, 620)
	g2.tt.Type("hi")
	g2.tt.Advance(7 * time.Second)
	g2.tt.Key(0, ui.KeyEscape)
	g2.tt.Advance(1500 * time.Millisecond)
	g2.tt.Frame()
	if g2.r.Engine().Phase != session.Failure || g2.r.exitHintOff.IsZero() {
		t.Fatalf("want an armed confirmation over the wipe, phase %v", g2.r.Engine().Phase)
	}
	if got := g2.r.exitHint(); got != tokens.StrExitHintNothing {
		t.Fatalf("armed over the wipe: %q", got)
	}
	k := keptRig(t)
	if got := armed(k); got != tokens.StrExitHint {
		t.Fatalf("kept screen: %q", got)
	}
}
