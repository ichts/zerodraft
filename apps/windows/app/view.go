package app

import (
	_ "embed"
	"fmt"
	"math"

	"github.com/ELY-Open-Source/CrychicUI/button"
	"github.com/egoist/mygo/ui"

	"github.com/ichts/zerodraft/apps/windows/fonts"
	"github.com/ichts/zerodraft/apps/windows/licence"
	"github.com/ichts/zerodraft/apps/windows/room"
	"github.com/ichts/zerodraft/apps/windows/tokens"
)

//go:embed lockup.svg
var lockupSVG []byte

var lockup = ui.MustParseSVG(lockupSVG)

type uiState struct {
	durIdx, silIdx int
	field          string // the field's own value, per card
}

// View is the window content: the room while a session is open, one of the cards otherwise.
func (a *App) View(c *ui.Context) {
	a.ctx = c
	dark := c.Theme().Dark
	if a.surface == Session && a.rm != nil {
		a.rm.View(c.Key("room")) // one identity per surface, so a new surface's AutoFocus fires
		return
	}
	c.SetTheme(room.Theme(dark))
	c = c.Key(int(a.surface))
	a.ctx = c
	switch a.surface {
	case Home:
		a.homeView(c, dark)
	case Upgrade:
		a.upgradeView(c, dark)
	case Settings:
		a.settingsView(c, dark)
	case Rules:
		a.rulesView(c, dark)
	default:
		a.homeView(c, dark)
	}
}

// ---- the After vocabulary, drawn with mygo

type pal struct{ dark bool }

func (p pal) of(r tokens.Role) ui.Color { return room.Color(r, p.dark) }

func (p pal) ink() ui.Color    { return p.of(tokens.Ink) }
func (p pal) mute() ui.Color   { return p.of(tokens.Mute) }
func (p pal) chrome() ui.Color { return p.of(tokens.Chrome) }

// page is the window: the page colour with one centred card.
func page(c *ui.Context, p pal, label string, fn func()) {
	ui.Box(c).Fill().Label(label).Background(p.of(tokens.Page)).Justify(ui.Center).AlignItems(ui.Center).Children(fn)
}

// card is the white sheet with its ring and the one shadow (FirstLineCardView).
func card(c *ui.Context, p pal, width, padTop, padSide float32, fn func()) {
	el := ui.Column(c).Width(width).Padding(padTop, padSide).AlignItems(ui.Center).
		Background(p.of(tokens.Sheet)).Radius(tokens.RadiusCard).Border(1, p.of(tokens.SheetRing))
	el = shadows(el, p.dark)
	el.Children(fn)
}

func shadows(el ui.Element, dark bool) ui.Element {
	black := room.Alpha(ui.RGB(0, 0, 0), 0.05)
	if dark {
		return el.Shadow(0, 1, 1, 0, room.Alpha(ui.RGB(0, 0, 0), 0.25)).Shadow(0, 28, 28, 0, room.Alpha(ui.RGB(0, 0, 0), 0.60))
	}
	ink := room.Color(tokens.Ink, false)
	return el.Shadow(0, 1, 1, 0, black).Shadow(0, 12, 12, 0, room.Alpha(ink, 0.12)).Shadow(0, 36, 36, 0, room.Alpha(ink, 0.20))
}

func gap(c *ui.Context, h float32) { ui.Box(c).Height(h) }

// text is one role of text; centre is the card default.
func text(c *ui.Context, s string, size float32, weight int, col ui.Color) ui.Element {
	return ui.Text(c, s).FontSize(size).FontWeight(weight).TextColor(col).LineHeight(1.2)
}

func display(c *ui.Context, p pal, s string, size float32) ui.Element {
	return text(c, s, size, 600, p.ink()).TextAlign(ui.Center)
}

func sub(c *ui.Context, p pal, s string) ui.Element {
	return text(c, s, 15, 400, p.mute()).TextAlign(ui.Center)
}

func smallLabel(c *ui.Context, p pal, s string) ui.Element {
	return text(c, s, 13, 600, p.chrome())
}

// primary is the 48 pt ink pill (FirstLineButtons.primary); outline the 48 pt sheet pill beside it.
func primary(c *ui.Context, label string) ui.Element {
	return button.Pill(c, label).Height(48).Padding(0, 24).FontSize(15).FontWeight(600).AlignSelf(ui.Center).Justify(ui.Center).AlignItems(ui.Center)
}

func secondary(c *ui.Context, p pal, label string) ui.Element {
	return button.Outline(c, label).Height(48).Padding(0, 20).FontSize(15).FontWeight(600).Radius(999).
		Background(p.of(tokens.Sheet)).AlignSelf(ui.Center).Justify(ui.Center).AlignItems(ui.Center)
}

// link is a quiet text button (FirstLineLinkButton: 13 medium, chrome).
func link(c *ui.Context, p pal, label string) ui.Element {
	return button.Ghost(c, label).Padding(4, 8).FontSize(13).FontWeight(500).TextColor(p.chrome()).AlignSelf(ui.Center)
}

// status is the sentence line (FirstLineStatusView): its text alone, no leading mark.
func status(c *ui.Context, p pal, s string, bad bool, maxW float32) {
	tc := p.chrome()
	if bad {
		tc = p.of(tokens.Red)
	}
	ui.Row(c).AlignItems(ui.Start).MaxWidth(maxW).Children(func() {
		text(c, s, 13, 400, tc).LineHeight(1.35)
	})
}

// segmented is the 40 pt track with 34 pt pills (FirstLineSegmentedControl).
func segmented(c *ui.Context, p pal, sel *int, label string, items []string) {
	seg := ui.SegmentedBase(c, sel, len(items))
	seg.Track.Label(label).Padding(3).Gap(2).Radius(20).Background(p.of(tokens.SegmentTrack)).Height(40).AlignSelf(ui.Center).Children(func() {
		for i, it := range items {
			s := seg.Segment(i).Height(34).MinWidth(52).Padding(0, 14).Radius(17).Label(it).Justify(ui.Center).AlignItems(ui.Center)
			on := i == *sel
			col := p.chrome()
			if on {
				col = p.ink()
				s.Background(p.of(tokens.Sheet)).Border(1, p.of(tokens.Hair)).Shadow(0, 1, 2, 0, room.Alpha(p.of(tokens.Shadow), 0.12))
			}
			s.Children(func() { text(c, it, 14, 500, col).SingleLine() })
		}
	})
}

// field is the 44 pt text field of the activation card.
// field is the one licence-key input; the activation card passes no placeholder (its label names the field), Settings passes the one placeholder.
func (a *App) field(c *ui.Context, p pal, value *string, placeholder, label string) ui.Element {
	return ui.TextInput(c.Key("order"), value).Placeholder(placeholder).Label(label).Width(464).Height(44).FontSize(17).AlignSelf(ui.Center).
		Background(p.of(tokens.Sheet)).Radius(tokens.RadiusControl).Border(1, p.of(tokens.HairStrong))
}

// chipLockup is BrandChipLockupView: the A mark chip (the page-coloured plate with its hair edge, 22.33 percent
// corners, a square of the lockup's height) under the split W, then the wordmark, both from the Mac's one SVG that
// spans the whole box. The plate takes the page token because the lockup sits on the sheet card (D-075).
func chipLockup(pp *ui.Painter, r ui.Rect, p pal) {
	plate := ui.Rect{X: r.X, Y: r.Y, W: r.H, H: r.H}
	radius := r.H * tokens.ChipCornerShare
	pp.Fill(plate, p.of(tokens.Page), radius)
	pp.Stroke(ui.Rect{X: plate.X + 0.5, Y: plate.Y + 0.5, W: plate.W - 1, H: plate.H - 1}, p.of(tokens.HairStrong), radius-0.5, 1)
	pp.Icon(lockup, r, p.ink())
}

// ---- Home

func (a *App) homeView(c *ui.Context, dark bool) {
	p := pal{dark}
	snap := a.lic.Snapshot()
	if c.Shortcut(ui.Cmd, ui.KeyComma) {
		a.openSettings()
	}
	page(c, p, "Write It Down", func() {
		card(c, p, 560, 44, 48, func() {
			var chipW, chipH float32 = tokens.ChipPickerTypeSize * tokens.ChipEmWidth, tokens.ChipPickerTypeSize * tokens.ChipEmHeight
			// the help button (D-091, Mac iconCircle): a 32 DIP hairline circle on the lockup's centre line, flush with
			// the card's inner padding
			rules := button.Outline(c, "?").Label(tokens.HomeRulesHelp).Absolute().Top(44+chipH/2-16).Right(48).Size(32, 32).Padding(0).
				Radius(16).Border(1, p.of(tokens.HairStrong)).FontSize(14).FontWeight(600).TextColor(p.ink()).Justify(ui.Center).AlignItems(ui.Center)
			if rules.Clicked() {
				a.openRules()
			}
			ui.Box(c).Size(chipW, chipH).Label(tokens.HomeLockupLabel).Role(ui.RoleImage).
				Draw(func(pp *ui.Painter, r ui.Rect) { chipLockup(pp, r, p) })
			// the vertical gaps below are the Mac's (32, 8, 20, 8, 26, 18) less what Segoe UI Variable's taller line box
			// adds, measured ink to ink against the Mac picker at 1040 x 720 (scripts/screens.sh, SYNC.md row 34);
			// the picker has no title (D-096), the "Minutes" label carries the meaning
			gap(c, 28)
			smallLabel(c, p, tokens.HomeMinutes)
			gap(c, 7)
			mins := make([]string, len(tokens.DurationChoices))
			for i, d := range tokens.DurationChoices {
				mins[i] = fmt.Sprint(d / 60)
			}
			segmented(c, p, &a.ui.durIdx, "Session length", mins)
			a.setDuration(tokens.DurationChoices[a.ui.durIdx])
			gap(c, 20)
			smallLabel(c, p, tokens.HomeSilence)
			gap(c, 7)
			segmented(c, p, &a.ui.silIdx, tokens.HomeSilence, tokens.SilenceLabels)
			a.setSilence(tokens.SilenceChoices[a.ui.silIdx])
			gap(c, 26)
			begin := primary(c, tokens.HomeBegin).Label("Begin writing").AutoFocus()
			if begin.Clicked() || c.Shortcut(0, ui.KeyEnter) {
				a.Begin()
			}
			gap(c, 18)
			if !snap.Full {
				status(c, p, snap.AccessText, snap.TrialError != "", 400)
			}
			gap(c, 6)
			ui.Row(c).Gap(4).Justify(ui.Center).Children(func() {
				if link(c, p, tokens.SettingsTitle).Clicked() {
					a.openSettings()
				}
			})
		})
	})
}

// ---- Rules

func (a *App) rulesView(c *ui.Context, dark bool) {
	p := pal{dark}
	if c.Shortcut(0, ui.KeyEscape) || c.Shortcut(0, ui.KeyEnter) {
		a.closeRules()
	}
	// Three short lines at one level (D-101): the scale's 15 pt body in ink on a 1.5 line box. The card hugs its longest
	// line, never past the 60-character measure, plus the same inset each side.
	lines := rulesLines(a.prefs.SilenceSeconds)
	measure := rulesMeasure(lines)
	page(c, p, tokens.HomeRulesHelp, func() {
		card(c, p, measure+2*tokens.RulesCardInset, 40, tokens.RulesCardInset, func() {
			ui.Column(c).Width(measure).AlignItems(ui.Start).Children(func() {
				for i, line := range lines {
					if i > 0 {
						gap(c, tokens.RulesRuleGap)
					}
					text(c, line, 15, 400, p.ink()).LineHeight(tokens.RulesBodyLeading).Width(measure)
				}
				gap(c, tokens.RulesDoneGap)
			})
			done := primary(c, tokens.RulesDone).Label("Close how it works").AutoFocus()
			if done.Clicked() {
				a.closeRules()
			}
		})
	})
}

// rulesLines is the sheet's copy: the tokens' three lines with the picker's silence limit in the second.
func rulesLines(silenceSeconds int) []string {
	return []string{tokens.RulesLine1, fmt.Sprintf(tokens.RulesLine2Format, silenceSeconds), tokens.RulesLine3}
}

// rulesMeasure is the widest line, rounded up, but never wider than 60 characters of the body face.
func rulesMeasure(lines []string) float32 {
	var widest float32
	for _, l := range lines {
		widest = max(widest, room.TextWidth(l, 15, 400))
	}
	limit := float32(math.Round(float64(tokens.RulesMeasureChars * room.TextWidth("0", 15, 400))))
	return min(limit, float32(math.Ceil(float64(widest))))
}

const roomSerif = fonts.DisplayStack // the rules heading is Allo 540, the Mac's display weight (D-125)

// ---- Upgrade (the activation card)

func (a *App) upgradeView(c *ui.Context, dark bool) {
	p := pal{dark}
	snap := a.lic.Snapshot()
	if c.Shortcut(ui.Cmd, ui.KeyComma) { // the card has no Settings link: the shortcut is its way there
		a.openSettings()
	}
	licensed := snap.Full
	if licensed && snap.Err != nil && snap.Err.Kind != licence.KindCleanupFailure {
		licensed = false
	}
	page(c, p, tokens.UpgradeTitle, func() {
		// 39 where the Mac's inset is 44: the title's ink starts 5 DIP lower in Segoe UI Variable's line box than in SF's
		card(c, p, 560, 39, 48, func() {
			title, subtitle := tokens.UpgradeTitle, tokens.UpgradeSubtitle
			if licensed {
				title, subtitle = tokens.UpgradeTitleLicensed, tokens.UpgradeSubtitleLicensed
			}
			ui.Column(c).Width(464).AlignItems(ui.Center).Children(func() {
				display(c, p, title, 34)
				gap(c, 6)
				sub(c, p, subtitle).MaxWidth(440)
				gap(c, 25)
				if licensed {
					a.licensedBlock(c, p, snap)
					return
				}
				ui.Column(c).Width(464).AlignItems(ui.Start).Children(func() {
					smallLabel(c, p, tokens.UpgradeFieldLabel)
					gap(c, 8)
				})
				field := a.field(c, p, &a.key, "", tokens.UpgradeFieldLabel).AutoFocus()
				if field.Changed() {
					a.emptyShown = false
					a.lic.ClearActivationError()
				}
				submit := field.Submitted()
				gap(c, 16)
				ui.Row(c).Gap(12).Justify(ui.Center).Children(func() {
					label := tokens.UpgradeActivate
					if snap.Activating {
						label = tokens.UpgradeActivating
					}
					// the pill holds its widest label, so Activating never widens it or pushes Buy (Q-24)
					widest := max(room.TextWidth(tokens.UpgradeActivate, 15, 600), room.TextWidth(tokens.UpgradeActivating, 15, 600),
						room.TextWidth(tokens.UpgradeBegin, 15, 600))
					act := primary(c, label).MinWidth(widest + 48).Disabled(snap.Activating)
					if (act.Clicked() || submit) && !snap.Activating {
						a.activate()
					}
					// No disabled Buy: with checkout unavailable the card would offer a paid action that cannot complete. While a
					// launch check or a key activation runs the paid path is not settled, so Buy waits (D-076 item 3).
					if snap.CheckoutOK {
						buyLabel := fmt.Sprintf(tokens.UpgradeBuyFormat, tokens.DisplayPrice)
						if snap.CheckingOut {
							buyLabel = tokens.UpgradeOpeningCheckout
						}
						buy := secondary(c, p, buyLabel).Disabled(snap.CheckingOut || snap.Activating || snap.Validating)
						if buy.Clicked() {
							a.buy()
						}
					}
				})
				// the entry card keeps one feedback line open, so an answer lands without moving the card (Q-24)
				if msg, bad := a.feedback(snap); msg != "" || !licensed {
					gap(c, 14)
					text(c, pick(msg == "", " ", msg), 13, 400, pick(bad, p.of(tokens.Red), p.mute())).TextAlign(ui.Center).MaxWidth(440).LineHeight(1.35)
				}
				gap(c, 12)
				status(c, p, tokens.UpgradePricing, false, 440)
				gap(c, 13)
				if !snap.CheckoutOK {
					text(c, tokens.UpgradeCheckoutUnavailable, 13, 400, p.chrome()).MaxWidth(440)
					gap(c, 20)
				} else {
					// Next to Buy, the same sentence the Mac card shows: what the click does and who takes the payment.
					text(c, tokens.UpgradeCheckoutNote, 13, 400, p.chrome()).MaxWidth(440)
					gap(c, 20)
				}
				// the free route is a real 48 pt outlined control with a hit area and a focus ring, not a caption-shaped link
				if secondary(c, p, tokens.UpgradeWebTrial).Clicked() {
					a.openWebTrial()
				}
			})
		})
	})
}

// feedback is the one line under the buttons: this attempt's error, the empty-field prompt, or the standing
// licence state (Mac UpgradeViewController.refreshLicense). bad is the red tone.
func (a *App) feedback(s licence.Snapshot) (string, bool) {
	if s.Activating { // while a key check runs the card says so instead of the standing status
		return tokens.UpgradeChecking, false
	}
	if s.Err != nil {
		return s.Err.Error(), true
	}
	if a.emptyShown {
		return tokens.UpgradeEnterFirst, true
	}
	hide := s.Status == licence.Inactive && s.TrialError == ""
	if hide {
		return "", false
	}
	bad := s.TrialError != "" || s.Status == licence.Revoked || s.Status == licence.Invalid
	return s.AccessText, bad && !s.Validating
}

func (a *App) licensedBlock(c *ui.Context, p pal, s licence.Snapshot) {
	if s.Err != nil && s.Err.Kind == licence.KindCleanupFailure {
		text(c, tokens.UpgradeCleanupActive+"\n"+s.Err.Error(), 13, 400, p.of(tokens.Red)).TextAlign(ui.Center).MaxWidth(440)
		gap(c, 14)
	}
	start := primary(c, tokens.UpgradeBegin).AutoFocus()
	if start.Clicked() || c.Shortcut(0, ui.KeyEnter) {
		a.startWriting()
	}
}

func pick[T any](b bool, yes, no T) T {
	if b {
		return yes
	}
	return no
}

// ---- Settings (licence and about)

func (a *App) settingsView(c *ui.Context, dark bool) {
	p := pal{dark}
	snap := a.lic.Snapshot()
	if c.Shortcut(0, ui.KeyEscape) {
		a.closeSettings()
	}
	page(c, p, tokens.SettingsTitle, func() {
		card(c, p, 560, 40, 48, func() {
			ui.Column(c).Width(464).AlignItems(ui.Start).Children(func() {
				ui.Row(c).Width(464).Justify(ui.SpaceBetween).AlignItems(ui.Center).Children(func() {
					text(c, tokens.SettingsTitle, 28, 600, p.ink())
					if link(c, p, tokens.SettingsDone).Clicked() {
						a.closeSettings()
					}
				})
				gap(c, 24)
				text(c, tokens.SettingsLicense, 15, 600, p.ink())
				gap(c, 10)
				stateText := snap.StatusText
				if !snap.Full && snap.Err != nil {
					stateText = snap.Err.Error()
				}
				text(c, stateText, 13, 400, pick(!snap.Full && (snap.Err != nil || snap.Status == licence.Revoked || snap.Status == licence.Invalid), p.of(tokens.Red), p.mute())).LineHeight(1.35)
				if snap.Full {
					if !snap.ActivatedAt.IsZero() {
						gap(c, 2)
						text(c, fmt.Sprintf(tokens.SettingsActivated, snap.ActivatedAt.Local().Format("Jan 2, 2006, 3:04 PM")), 13, 400, p.mute())
					}
					if !snap.ValidatedAt.IsZero() {
						gap(c, 2)
						text(c, fmt.Sprintf(tokens.SettingsLastValidated, snap.ValidatedAt.Local().Format("Jan 2, 2006, 3:04 PM")), 13, 400, p.mute())
					}
				} else {
					gap(c, 14)
					ui.Divider(c).Width(464).Background(p.of(tokens.Hair))
					gap(c, 14)
					field := a.field(c, p, &a.key, tokens.SettingsFieldPlaceholder, tokens.SettingsFieldPlaceholder)
					if field.Changed() {
						a.lic.ClearActivationError()
					}
					submit := field.Submitted()
					gap(c, 12)
					ui.Row(c).Width(464).Gap(12).Justify(ui.End).Children(func() {
						label := pick(snap.Activating, tokens.UpgradeActivating, tokens.UpgradeActivate)
						// the pill holds its widest label, so Activating never widens it or pushes Buy (Q-24)
						widest := max(room.TextWidth(tokens.UpgradeActivate, 15, 600), room.TextWidth(tokens.UpgradeActivating, 15, 600),
							room.TextWidth(tokens.UpgradeBegin, 15, 600))
						act := primary(c, label).MinWidth(widest + 48).Disabled(snap.Activating)
						if (act.Clicked() || submit) && !snap.Activating {
							a.activate()
						}
						buy := secondary(c, p, fmt.Sprintf(tokens.UpgradeBuyFormat, tokens.DisplayPrice)).Disabled(!snap.CheckoutOK || snap.CheckingOut)
						if buy.Clicked() {
							a.buy()
						}
					})
					if !snap.CheckoutOK {
						gap(c, 8)
						text(c, tokens.UpgradeCheckoutUnavailable, 13, 400, p.mute())
					}
				}
				gap(c, 24)
				text(c, tokens.SettingsAbout, 15, 600, p.ink())
				gap(c, 10)
				ver := a.env.Version
				text(c, "Write It Down  -  "+fmt.Sprintf(tokens.SettingsVersionFormat, ver), 13, 400, p.mute())
			})
		})
	})
}
