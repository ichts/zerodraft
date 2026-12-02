import AppKit
import Testing
@testable import WriteItDown

@MainActor
struct RoundThreeTests {
    // MARK: - Card alignment

    @Test func licensedCardCentresBeginAndPreLicenceGroup() throws {
        let licensed = UpgradeViewController(appState: licensedTestState())
        let window = makeWindow(licensed)
        let card = try #require(descendants(of: licensed.view, of: FirstLineCardView.self).first)
        let content = card.contentView
        let start = try #require(descendants(of: content, of: NSButton.self).first { $0.title == "Begin" })
        assertCentred(start, in: content, "licensed Begin")

        let inactive = UpgradeViewController(appState: try trialState(used: 3))
        let inactiveWindow = makeWindow(inactive)
        let inactiveCard = try #require(descendants(of: inactive.view, of: FirstLineCardView.self).first)
        let inactiveContent = inactiveCard.contentView
        let activate = try #require(descendants(of: inactiveContent, of: NSButton.self).first { $0.title == "Activate" })
        let buy = try #require(descendants(of: inactiveContent, of: NSButton.self).first { $0.title.hasPrefix("Buy a license") })
        let activateRect = inactiveContent.convert(activate.bounds, from: activate)
        let buyRect = inactiveContent.convert(buy.bounds, from: buy)
        let groupCentre = (min(activateRect.minX, buyRect.minX) + max(activateRect.maxX, buyRect.maxX)) / 2
        #expect(abs(groupCentre - inactiveContent.bounds.midX) <= 1,
                "pre-licence action group must stay centred as a unit")
        window.orderOut(nil)
        inactiveWindow.orderOut(nil)
    }

    @Test func inkFocusLayerSurvivesPresentationCopies() throws {
        let button = FirstLineInkFocusButton(frame: NSRect(x: 0, y: 0, width: 140, height: 44))
        let ring = try #require(button.layer?.sublayers?.first)
        let copy = CALayer(layer: ring)
        #expect(copy.bounds == ring.bounds)
        #expect(copy.frame == ring.frame)
    }

    /// D-126: every control, the ink pill included, wears the same 2 pt ink ring 3 pt outside it, so the ring shows
    /// on the white paper, the black paper and a card alike.
    @Test func everyPillWearsTheOuterInkRing() throws {
        let action = #selector(NSResponder.selectAll(_:))
        let primary = try #require(FirstLineButtons.primary(title: "Begin", target: nil, action: action)
            as? FirstLineInkFocusButton)
        let roomPrimary = try #require(FirstLineButtons.roomPrimary(title: "Copy text", target: nil,
                                                                   action: action, reducesMotion: { true })
            as? FirstLineInkFocusButton)
        let secondary = try #require(FirstLineButtons.secondary(title: "Begin again", target: nil, action: action)
            as? FirstLineInkFocusButton)
        let quiet = try #require(FirstLineButtons.link(title: "Esc to exit", target: nil, action: action)
            as? FirstLineInkFocusButton)
        #expect(primary.inkFocusRingInset == 3)
        #expect(roomPrimary.inkFocusRingInset == 3)
        #expect(sameRGB(primary.inkFocusRingColor, FirstLineColors.inkNSColor))
        #expect(secondary.inkFocusRingInset == 3)
        #expect(quiet.inkFocusRingInset == 3)
    }

    /// Q-24: pressing Activate turns its label into Activating and nothing moves: the pill keeps its width and place,
    /// Buy keeps its place, and the card keeps its frame.
    @Test func activatingMovesNothing() throws {
        func read(_ inFlight: Bool) throws -> (pill: NSRect, buy: NSRect, card: NSRect) {
            let state = try trialState(used: 3)
            state.licenseActivationInFlight = inFlight
            let controller = UpgradeViewController(appState: state)
            let window = makeWindow(controller)
            defer { window.orderOut(nil) }
            let buttons = descendants(of: controller.view, of: NSButton.self)
            let pill = try #require(buttons.first { $0.title == (inFlight ? "Activating" : "Activate") })
            let buy = try #require(buttons.first { $0.title.hasPrefix("Buy") })
            let card = try #require(descendants(of: controller.view, of: FirstLineCardView.self).first)
            let frame = { (view: NSView) in controller.view.convert(view.bounds, from: view) }
            return (frame(pill), frame(buy), frame(card))
        }
        // The click itself moves nothing either: in the turn before the activation task runs, the card keeps its frame.
        let state = try trialState(used: 3)
        let controller = UpgradeViewController(appState: state)
        let window = makeWindow(controller)
        defer { window.orderOut(nil) }
        let card = try #require(descendants(of: controller.view, of: FirstLineCardView.self).first)
        let field = try #require(descendants(of: controller.view, of: NSTextField.self).first { $0.isEditable })
        let activate = try #require(descendants(of: controller.view, of: NSButton.self).first { $0.title == "Activate" })
        field.stringValue = "WID-KEY"
        let before = controller.view.convert(card.bounds, from: card)
        activate.performClick(nil)
        controller.view.layoutSubtreeIfNeeded()
        let after = controller.view.convert(card.bounds, from: card)
        #expect(abs(before.minY - after.minY) < 0.5 && abs(before.height - after.height) < 0.5,
                "the click moved the card from \(before) to \(after)")
        let rest = try read(false), busy = try read(true)
        #expect(abs(rest.pill.width - busy.pill.width) < 0.5, "the pill went from \(rest.pill.width) to \(busy.pill.width)")
        #expect(abs(rest.buy.minX - busy.buy.minX) < 0.5, "Buy moved \(busy.buy.minX - rest.buy.minX) pt")
        #expect(abs(rest.card.minY - busy.card.minY) < 0.5 && abs(rest.card.height - busy.card.height) < 0.5,
                "the card moved from \(rest.card) to \(busy.card)")
    }

    /// Q-14: with checkout unavailable, the status line keeps the same 20 pt before the web trial pill that the
    /// checkout note keeps when checkout is there (Artist audit: it was 7 pt).
    @Test func theUnavailableCheckoutLineKeepsItsSpace() throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        var settings = AppSettings.defaultValue
        settings.trialSessionsUsed = 3
        let store = SettingsStore(configDirectory: root)
        try store.save(settings)
        let state = AppState(settingsStore: store, licenseClient: MockLicenseClient(),
                             checkoutClient: HostedCheckoutClient(baseURL: nil),
                             installIDStore: InstallIDStore(configDirectory: root), productID: "prod_mock")
        let controller = UpgradeViewController(appState: state)
        let window = makeWindow(controller)
        defer { window.orderOut(nil) }
        let status = try #require(descendants(of: controller.view, of: NSTextField.self)
            .first { $0.stringValue == "Checkout is not available yet." && !$0.isHiddenOrHasHiddenAncestor })
        let trial = try #require(descendants(of: controller.view, of: NSButton.self).first { $0.title == "Try the free web room" })
        let gap = controller.view.convert(status.bounds, from: status).minY - controller.view.convert(trial.bounds, from: trial).maxY
        #expect(abs(gap - 20) < 1, "status to web trial is \(gap) pt")
    }

    /// Q-14, D-084: the license field on the activation card and in Settings sets its text on the field's vertical
    /// centre and draws the card's own surface and hairline, not the system bezel's cool grey.
    @Test func theLicenseFieldIsCentredAndDrawsTheCardSurface() throws {
        let upgrade = UpgradeViewController(appState: try trialState(used: 3))
        let settings = SettingsViewController(appState: try trialState(used: 3))
        for controller in [upgrade, settings] as [NSViewController] {
            let window = makeWindow(controller, appearance: .darkAqua)
            defer { window.orderOut(nil) }
            let field = try #require(descendants(of: controller.view, of: NSTextField.self)
                .first { $0.isEditable && !$0.isHiddenOrHasHiddenAncestor }, "\(controller) has no license field")
            #expect(!field.isBezeled, "\(controller): the field draws the system bezel")
            let cell = try #require(field.cell)
            let text = cell.drawingRect(forBounds: field.bounds)
            let line = ceil(NSLayoutManager().defaultLineHeight(for: try #require(field.font)))
            let above = text.minY - field.bounds.minY
            let below = field.bounds.maxY - (text.minY + line)
            #expect(abs(above - below) <= 1, "\(controller): text sits \(above) pt from the top and \(below) pt from the bottom")
            // The caret line while typing sits where the text is drawn.
            window.makeFirstResponder(field)
            let editor = try #require(field.currentEditor())
            let editing = field.convert(editor.bounds, from: editor)
            #expect(abs(editing.midY - (text.minY + line / 2)) <= 2, "\(controller): the field editor sits at \(editing), the text at \(text)")
            let fill = try #require(field.layer?.backgroundColor.flatMap { NSColor(cgColor: $0) })
            #expect(resolved(fill, .darkAqua) == resolved(FirstLineColors.sheetNSColor, .darkAqua),
                    "\(controller): the field is not the card surface")
        }
    }

    // MARK: - Picker access line

    @Test func licensedPickerHidesAccessLineAndTrialPickerKeepsIt() throws {
        let licensed = HomeViewController(appState: licensedTestState())
        _ = makeWindow(licensed)
        let licensedTexts = descendants(of: licensed.view, of: NSTextField.self).map(\.stringValue)
        #expect(licensedTexts.contains("License active.") == false ||
                descendants(of: licensed.view, of: NSTextField.self)
                    .filter { $0.stringValue == "License active." }
                    .allSatisfy(\.isHiddenOrHasHiddenAncestor))

        let trial = HomeViewController(appState: try trialState(used: 2))
        _ = makeWindow(trial)
        let trialLine = try #require(descendants(of: trial.view, of: NSTextField.self)
            .first { $0.stringValue == "1 free session left." })
        #expect(!trialLine.isHiddenOrHasHiddenAncestor)
    }

    // MARK: - Ink focus on every control

    @Test func everyCardControlUsesTheInkFocusRingInLightAndDark() throws {
        let now = MutableRoundClock(0)
        let engine = SessionEngine(now: { now.now })
        let roomState = licensedTestState(sessionEngine: engine,
                                          settingsStore: SettingsStore(configDirectory: tempRoot()),
                                          installIDStore: InstallIDStore(configDirectory: tempRoot()))
        roomState.startSession(duration: 60)
        let room = SessionViewController(appState: roomState)
        _ = room.view
        let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
        editor.insertText("one line of draft", replacementRange: NSRange(location: NSNotFound, length: 0))
        for second in stride(from: 4.0, to: 60.0, by: 4.0) {
            now.now = second
            engine.registerMarkedTextActivity()
        }
        now.now = 60
        room.tick()

        let cards: [(String, NSViewController)] = [
            ("picker", HomeViewController(appState: try trialState(used: 2))),
            ("activation", UpgradeViewController(appState: try trialState(used: 3))),
            ("licensed", UpgradeViewController(appState: licensedTestState())),
            ("settings", SettingsViewController(appState: licensedTestState())),
            ("settings-updates", SettingsViewController(appState: licensedTestState(),
                                                       updateSettings: StubUpdateSettings())),
            ("room", SessionViewController(appState: licensedTestState())),
            ("kept", room),
        ]
        for appearance in [NSAppearance.Name.aqua, .darkAqua] {
            for (name, controller) in cards {
                let window = makeWindow(controller, appearance: appearance)
                let controls = descendants(of: controller.view, of: NSButton.self)
                #expect(!controls.isEmpty, "\(name) has no buttons")
                for control in controls {
                    #expect(control.focusRingType == .none, "\(name) control \(control.title) falls back to the system ring")
                    let ringing = try #require(control as? FirstLineInkFocusRinging,
                                               "\(name) control \(control.title) has no ink ring")
                    window.makeFirstResponder(control)
                    control.needsDisplay = true
                    control.displayIfNeeded()
                    #expect(ringing.showsInkFocusRing, "\(name) control \(control.title) did not show the ink ring")
                    let ringColor = resolved(ringing.inkFocusRingColor, appearance)
                    // A control on the sheet takes the sheet's roles, as the web rebinds `--ink` and `--on-ink`
                    // inside the paper (D-120); a control on a card takes the page's.
                    let onPaper = (control as? FirstLineInkFocusButton)?.onPaper ?? false
                    // Every control, the ink pill included, wears the ink ring (D-126).
                    let ink = resolved(onPaper ? FirstLineColors.paperInkNSColor : FirstLineColors.inkNSColor, appearance)
                    #expect(ringColor == ink, "\(name) control \(control.title) ring is not the ink token")
                }
                window.orderOut(nil)
            }
        }
    }

    // MARK: - Empty caret and placeholder

    @Test func emptyCaretAndCountPromptShareTheInsertionColumnWithTheFirstGlyph() throws {
        let state = licensedTestState()
        state.startSession()
        let room = SessionViewController(appState: state)
        let window = makeWindow(room)
        let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
        let paper = try #require(editor.enclosingScrollView?.superview)
        let container = try #require(editor.textContainer)
        room.view.layoutSubtreeIfNeeded()

        // No hint near the line. The bottom-right count slot carries the instruction
        // in the count's own style until the first keystroke.
        #expect(!descendants(of: room.view, of: NSTextField.self).contains { $0.stringValue == "Start typing." },
                "the empty room still shows an under-line hint")
        let prompt = try #require(descendants(of: room.view, of: NSTextField.self)
            .first { $0.stringValue == "Type to begin" })
        #expect(!prompt.isHiddenOrHasHiddenAncestor)
        #expect(prompt.font?.pointSize == 13, "the prompt does not use the count style")

        // The writing line holds only the caret at the centred insertion point.
        let emptyCaret = editor.caretRectForCurrentInsertionPoint()
        let insertionX = editor.textContainerOrigin.x + container.containerSize.width / 2
        #expect(abs(emptyCaret.midX - insertionX) <= 1, "empty caret is not on the centred insertion point")
        let lineBaseline = try #require(editor.currentInsertionBaseline())
        let lineBaselineInPaper = paper.convert(NSPoint(x: 0, y: lineBaseline), from: editor).y

        // The first typed character is rendered at the caret; the count becomes the
        // word count; the line baseline does not move.
        editor.insertText("A", replacementRange: NSRange(location: NSNotFound, length: 0))
        room.view.layoutSubtreeIfNeeded()
        let layout = try #require(editor.layoutManager)
        layout.ensureLayout(for: container)
        let glyphBox = layout.boundingRect(forGlyphRange: NSRange(location: 0, length: 1), in: container)
        #expect(abs(editor.textContainerOrigin.x + glyphBox.midX - emptyCaret.midX) <= 1,
                "the first glyph appears away from the empty caret")
        let typedBaseline = try #require(editor.currentInsertionBaseline())
        let typedBaselineInPaper = paper.convert(NSPoint(x: 0, y: typedBaseline), from: editor).y
        #expect(abs(typedBaselineInPaper - lineBaselineInPaper) <= 1, "the writing line moved on the first key")
        let typedCaret = editor.caretRectForCurrentInsertionPoint()
        #expect(abs(typedCaret.minY - emptyCaret.minY) <= 1, "the caret jumped vertically on the first key")
        #expect(prompt.stringValue == "1 word", "the count did not replace the prompt on the first key")
        window.orderOut(nil)
    }

    @Test func compositionRendersOnTheWritingLineAndReplacesTheCountPrompt() throws {
        let state = licensedTestState()
        state.startSession()
        let room = SessionViewController(appState: state)
        let window = makeWindow(room)
        let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
        let container = try #require(editor.textContainer)
        let emptyBaseline = try #require(editor.currentInsertionBaseline())
        let prompt = try #require(descendants(of: room.view, of: NSTextField.self)
            .first { $0.stringValue == "Type to begin" })

        editor.setMarkedText("nihao", selectedRange: NSRange(location: 5, length: 0),
                             replacementRange: NSRange(location: NSNotFound, length: 0))
        room.refreshRoom()
        room.view.layoutSubtreeIfNeeded()
        #expect(editor.hasMarkedText())
        #expect(prompt.stringValue == "0 words", "the composition did not replace the count prompt")

        // The composition is laid into the writing line: centred in the measure and
        // on the same baseline, not in a separate position.
        let layout = try #require(editor.layoutManager)
        layout.ensureLayout(for: container)
        let marked = editor.markedRange()
        let line = layout.lineFragmentUsedRect(forGlyphAt: layout.glyphIndexForCharacter(at: marked.location),
                                               effectiveRange: nil)
        let lineCentre = editor.textContainerOrigin.x + line.midX
        let measureCentre = editor.textContainerOrigin.x + container.containerSize.width / 2
        #expect(abs(lineCentre - measureCentre) <= 1, "the composition is not centred on the writing line")
        #expect(abs(try #require(editor.currentInsertionBaseline()) - emptyBaseline) <= 1,
                "the composition baseline differs from the writing line baseline")
        window.orderOut(nil)
    }

    // MARK: - Full sheet and room bars

    @Test func sheetFillsTheWindowAndKeepsTheReadableColumn() throws {
        for size in [NSSize(width: 1040, height: 720), NSSize(width: 1600, height: 1000)] {
            let state = licensedTestState()
            state.startSession()
            let room = SessionViewController(appState: state)
            let window = makeWindow(room, size: size)
            let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
            let scroll = try #require(editor.enclosingScrollView)
            let paper = try #require(scroll.superview)
            let insets = room.view.safeAreaInsets
            let bounds = room.view.bounds
            #expect(abs(paper.frame.minX - (insets.left + 32)) <= 1, "sheet leading margin at \(size)")
            #expect(abs(paper.frame.maxX - (bounds.maxX - insets.right - 32)) <= 1, "sheet trailing margin at \(size)")
            #expect(abs(paper.frame.minY - (insets.bottom + 32)) <= 1, "sheet bottom margin at \(size)")
            #expect(abs(paper.frame.maxY - (bounds.maxY - insets.top - 32)) <= 1, "sheet top margin at \(size)")
            let font = try #require(FirstLineTypography.writingNSFont(size: state.settings.writingFontSize.points))
            let character = ("0" as NSString).size(withAttributes: [.font: font]).width
            let expected = min(CGFloat(state.settings.writingAlignment.measureCharacters) * character,
                               scroll.bounds.width - 16)
            let measured = try #require(editor.textContainer).containerSize.width
            #expect(abs(measured - expected) <= 6, "writing column is \(measured), expected \(expected)")
            // The web's `max-width:62ch`: Allo's figure is wider than Newsreader's, so a 1040 pt window holds about
            // 56 of them and the column takes the sheet; a wide window reaches the 62ch cap and stops there.
            #expect(measured / character <= 62.5, "the column passed the 62ch cap")
            if size.width >= 1600 {
                #expect(abs(measured / character - 62) <= 0.5, "a wide sheet's column is not the 62ch cap")
            }
            window.orderOut(nil)
        }
    }

    @Test func roomBarRunsOneContinuousLinearAnimation() throws {
        let now = MutableRoundClock(0)
        let engine = SessionEngine(now: { now.now })
        let state = licensedTestState(sessionEngine: engine,
                                      settingsStore: SettingsStore(configDirectory: tempRoot()),
                                      installIDStore: InstallIDStore(configDirectory: tempRoot()))
        state.startSession(duration: 60)
        let room = SessionViewController(appState: state)
        let window = makeWindow(room)
        let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
        let paper = try #require(editor.enclosingScrollView?.superview)
        paper.needsDisplay = true
        paper.displayIfNeeded()
        let bars = descendants(of: room.view, of: FirstLineFillBar.self)
        // One bar only: the bottom silence bar was removed because it pulled the eye
        // away from the writing line.
        #expect(bars.count == 1, "the room must not carry a second (bottom) bar")
        let top = try #require(bars.first)
        #expect(abs(top.frame.height - FirstLineRadius.sheet) <= 0.5, "the bar box spans the corner radius so the stroke can follow the curve")
        #expect(abs(top.frame.maxY - paper.bounds.maxY) <= 1, "the session bar is pinned to the paper top")
        #expect(abs(top.frame.width - paper.bounds.width) <= 1)
        #expect(paper.layer?.masksToBounds == true, "the bar is clipped by the sheet's rounded rect")
        #expect(paper.layer?.cornerRadius == FirstLineRadius.sheet)
        // The stroke is the paper's own top border: it starts and ends on the side edges and
        // follows both corner arcs, so a full bar reaches the card's curve instead of floating inside it.
        let outline = try #require(top.borderPath, "the bar draws a rounded top border")
        let box = outline.boundingBox
        #expect(abs(box.minX) <= 0.01 && abs(box.maxX - top.bounds.width) <= 0.01, "the stroke touches both card edges")
        #expect(abs(box.maxY - top.bounds.maxY) <= 0.01, "the stroke touches the card's top edge")
        #expect(outline.contains(CGPoint(x: top.bounds.width / 2, y: top.bounds.maxY - 1)), "2 pt thick on the straight run")
        // The sheet's corner is the web's 4 pt (`--r-sheet`, D-120): outside the arc stays unpainted, and the
        // stroke tapers down the arc to the side edge (outer arc at x 0.13, inner at x 0.54, 3 pt down).
        #expect(FirstLineRadius.sheet == 4)
        #expect(!outline.contains(CGPoint(x: 0.3, y: top.bounds.maxY - 0.3)), "outside the corner curve stays unpainted")
        #expect(outline.contains(CGPoint(x: 0.3, y: top.bounds.maxY - 3)), "the stroke runs down the corner arc to the side edge")
        #expect(top.toolTip == nil)
        #expect(top.accessibilityLabel() == nil, "the bar is the only indicator: no label")
        #expect(abs(top.fraction - 1) <= 0.01, "the bar starts full")
        #expect(top.fractionAnimation == nil, "an idle bar has no animation")
        #expect(resolved(top.fillColor, .aqua) == resolved(FirstLineColors.paperInkNSColor, .aqua))

        now.now = 4
        engine.registerCommittedText("a")
        room.tick()
        for second in stride(from: 8.0, through: 28.0, by: 4.0) {
            now.now = second
            engine.registerCommittedText("a")
        }
        let animation = try #require(top.fractionAnimation,
                                     "the first input must start one continuous bar animation")
        #expect(abs((animation.duration) - 60) <= 0.01, "the animation spans the remaining session time")
        var start: [Float] = [0, 0]
        var end: [Float] = [0, 0]
        animation.timingFunction?.getControlPoint(at: 0, values: &start)
        animation.timingFunction?.getControlPoint(at: 1, values: &end)
        #expect(animation.timingFunction === CAMediaTimingFunction(name: .linear) ||
                (start == [0, 0] && end == [1, 1]), "the bar animation is linear")
        #expect(top.fraction == 0, "the model target is empty while the layer animates")
        // The visible bar must start full and shrink; a model-only animation from 0 to 0
        // draws no bar at all (the fourth hands-on report).
        let from = try #require(animation.fromValue as? NSNumber).doubleValue
        let to = try #require(animation.toValue as? NSNumber).doubleValue
        #expect(abs(from - Double(top.bounds.width)) <= 0.5,
                "the bar animation starts at \(from) pt, not the full \(top.bounds.width) pt")
        #expect(abs(to) <= 0.5, "the bar animation must end empty")
        // Visible and shrinking in the running window, not just in the model.
        CATransaction.flush()
        RunLoop.main.run(until: Date().addingTimeInterval(0.05))
        let presented = try #require(top.presentedWidth, "the bar has no presentation layer")
        #expect(presented > 0, "the bar is invisible in the running window")
        #expect(presented < top.bounds.width, "the bar is not shrinking")

        now.now = 30
        engine.registerCommittedText("a")
        room.tick()
        #expect(top.fractionAnimation === animation, "a tick must not restart the bar animation")

        now.now = 60
        room.tick()
        #expect(top.fraction == 0, "the bar empties at the session end")
        #expect(top.fractionAnimation == nil, "the bar animation ends with the session")
        window.orderOut(nil)
    }

    @Test func newSessionBarRestartsFromFullAfterAWipe() throws {
        let now = MutableRoundClock(0)
        let engine = SessionEngine(now: { now.now })
        let state = licensedTestState(sessionEngine: engine,
                                      settingsStore: SettingsStore(configDirectory: tempRoot()),
                                      installIDStore: InstallIDStore(configDirectory: tempRoot()))
        state.startSession(duration: 60)
        let room = SessionViewController(appState: state)
        let window = makeWindow(room)
        let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
        let bar = try #require(descendants(of: room.view, of: FirstLineFillBar.self).first)
        editor.insertText("abc", replacementRange: NSRange(location: NSNotFound, length: 0))

        now.now = 9
        room.tick()
        #expect(engine.phase == .failure)
        #expect(bar.fraction == 0)

        editor.setMarkedText("n", selectedRange: NSRange(location: 1, length: 0),
                             replacementRange: NSRange(location: NSNotFound, length: 0))
        room.tick()
        #expect(engine.phase == .writing)
        let animation = try #require(bar.fractionAnimation, "the new session has no bar animation")
        let from = try #require(animation.fromValue as? NSNumber).doubleValue
        #expect(abs(from - Double(bar.bounds.width)) <= 0.5,
                "the new session bar starts at \(from) pt, not the full \(bar.bounds.width) pt")

        CATransaction.flush()
        RunLoop.main.run(until: Date().addingTimeInterval(0.05))
        let presented = try #require(bar.presentedWidth, "the new session bar has no presentation layer")
        #expect(presented > 0, "the new session bar is invisible")
        window.orderOut(nil)
    }

    @Test func reducedMotionBarStepsWithoutAnimation() throws {
        let now = MutableRoundClock(0)
        let engine = SessionEngine(now: { now.now })
        let state = licensedTestState(sessionEngine: engine,
                                      settingsStore: SettingsStore(configDirectory: tempRoot()),
                                      installIDStore: InstallIDStore(configDirectory: tempRoot()))
        state.settings.reducedMotion = .always
        state.startSession(duration: 60)
        let room = SessionViewController(appState: state)
        room.barNow = { now.now }
        let window = makeWindow(room)
        let top = try #require(descendants(of: room.view, of: FirstLineFillBar.self).first)
        #expect(abs(top.fraction - 1) <= 0.01)

        now.now = 4
        engine.registerCommittedText("a")
        room.tick()
        #expect(top.fractionAnimation == nil, "Reduce Motion must not animate the bar")
        for second in stride(from: 8.0, through: 28.0, by: 4.0) {
            now.now = second
            engine.registerCommittedText("a")
        }
        now.now = 30
        engine.registerCommittedText("a")
        room.tick()
        #expect(top.fractionAnimation == nil)
        #expect(abs(top.fraction - engine.remaining / engine.duration) <= 0.02,
                "the reduced-motion bar steps with the remaining time")
        now.now = 60
        room.tick()
        #expect(top.fraction == 0)
        window.orderOut(nil)
    }

    // MARK: - IME composition paths

    @Test func markedBackspaceAndCandidateKeysPassThroughWithoutDeny() throws {
        let (editor, deny) = makeEditor()
        editor.setMarkedText("nihao", selectedRange: NSRange(location: 5, length: 0),
                             replacementRange: NSRange(location: NSNotFound, length: 0))
        #expect(editor.hasMarkedText())
        editor.deleteBackward(nil)
        #expect(deny.count == 0)

        for candidateKey in ["1", "2", " ", "\n"] {
            editor.setMarkedText("ni", selectedRange: NSRange(location: 2, length: 0),
                                 replacementRange: NSRange(location: NSNotFound, length: 0))
            let marked = editor.markedRange()
            editor.insertText(candidateKey, replacementRange: marked)
            #expect(deny.count == 0, "candidate key \(candidateKey.debugDescription) denied")
        }
        #expect(deny.count == 0)
    }

    @Test func commitReplacingMarkedRangeAfterUnmarkDoesNotDeny() throws {
        let (editor, deny) = makeEditor()
        editor.setMarkedText("nihao", selectedRange: NSRange(location: 5, length: 0),
                             replacementRange: NSRange(location: NSNotFound, length: 0))
        let marked = editor.markedRange()
        editor.insertText("你好", replacementRange: marked)
        #expect(deny.count == 0)
        #expect(editor.string == "你好")
        #expect(!editor.hasMarkedText())

        editor.setMarkedText("shijie", selectedRange: NSRange(location: 6, length: 0),
                             replacementRange: NSRange(location: NSNotFound, length: 0))
        let secondMarked = editor.markedRange()
        editor.unmarkText()
        editor.insertText("世界", replacementRange: secondMarked)
        #expect(deny.count == 0)
        #expect(editor.string == "你好世界")
    }

    @Test func markedReplacementAndDeleteCommandDoNotDeny() throws {
        let (editor, deny) = makeEditor()
        editor.setMarkedText("zhong", selectedRange: NSRange(location: 5, length: 0),
                             replacementRange: NSRange(location: NSNotFound, length: 0))
        editor.replaceCharacters(in: editor.markedRange(), with: "zhongguo")
        #expect(deny.count == 0)
        #expect(!AppendOnlyInputPolicy.shouldDenyCommand(#selector(NSResponder.deleteBackward(_:)), hasMarkedText: true))
        #expect(!AppendOnlyInputPolicy.shouldDenyCommand(Selector(("moveLeft:")), hasMarkedText: true))
        #expect(AppendOnlyInputPolicy.shouldDenyCommand(#selector(NSResponder.deleteBackward(_:)), hasMarkedText: false))
    }

    @Test func japaneseKoreanAndShuangpinSequencesStayCompositionSafe() throws {
        for (name, marked, committed) in [
            ("japanese", "にほん", "日本"),
            ("korean", "한국", "한국"),
            ("shuangpin", "ni", "你"),
            ("pinyin", "nihao", "你好"),
        ] {
            let (editor, deny) = makeEditor()
            editor.setMarkedText(marked, selectedRange: NSRange(location: (marked as NSString).length, length: 0),
                                 replacementRange: NSRange(location: NSNotFound, length: 0))
            let range = editor.markedRange()
            editor.deleteBackward(nil)
            #expect(deny.count == 0, "\(name) backspace denied")
            editor.insertText(committed, replacementRange: range)
            #expect(deny.count == 0, "\(name) commit denied")
            #expect(editor.string.contains(committed))
            editor.deleteBackward(nil)
            #expect(deny.count == 1, "\(name) committed deletion must deny")
        }
    }

    // MARK: - Warning placement and the exit row

    @Test func warningInkSitsUnderTheWritingLine() throws {
        for size in [NSSize(width: 1040, height: 720), NSSize(width: 1600, height: 1000),
                     NSSize(width: 1728, height: 1117)] {
            let now = MutableRoundClock(0)
            let engine = SessionEngine(now: { now.now })
            let state = licensedTestState(sessionEngine: engine,
                                          settingsStore: SettingsStore(configDirectory: tempRoot()),
                                          installIDStore: InstallIDStore(configDirectory: tempRoot()))
            state.startSession(duration: 60)
            let room = SessionViewController(appState: state)
            let window = makeWindow(room, size: size)
            let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
            let paper = try #require(editor.enclosingScrollView?.superview)
            // No descenders, so the last ink row of the line is its baseline.
            editor.insertText("hello there", replacementRange: NSRange(location: NSNotFound, length: 0))
            now.now = 6.5
            room.tick()
            room.view.layoutSubtreeIfNeeded()
            room.viewDidLayout()
            room.view.layoutSubtreeIfNeeded()
            room.view.displayIfNeeded()

            let rep = try #require(room.view.bitmapImageRepForCachingDisplay(in: room.view.bounds))
            room.view.cacheDisplay(in: room.view.bounds, to: rep)
            let scale = CGFloat(rep.pixelsWide) / room.view.bounds.width
            let paperTopFromRoomTop = room.view.bounds.height - paper.frame.maxY
            let baseline = try #require(editor.currentInsertionBaseline())
            let baselineFromTop = paperTopFromRoomTop
                + (paper.bounds.maxY - paper.convert(NSPoint(x: 0, y: baseline), from: editor).y)
            let x = (room.view.bounds.midX - 250)...(room.view.bounds.midX + 250)
            let y = (baselineFromTop - 60)...(paperTopFromRoomTop + paper.bounds.height - 40)
            // Ink, quiet and the red numeral (D-130) all sit below 0.4 luma; the flat washed sheet sits above 0.9.
            let runs = inkRowRuns(in: rep, scale: scale, x: x, y: y) { colour in
                let luma = 0.2126 * colour.redComponent + 0.7152 * colour.greenComponent + 0.0722 * colour.blueComponent
                return luma < 0.5
            }
            #expect(runs.count >= 3, "expected writing line, numeral and caption ink at \(size), got \(runs)")
            guard runs.count >= 3 else { break }
            let baselineRow = CGFloat(runs[0].max)
            let numeralTop = CGFloat(runs[1].min)
            let numeralBottom = CGFloat(runs[1].max)
            let captionTop = CGFloat(runs[2].min)
            let numeralDrop = (numeralTop - baselineRow) / scale
            let captionDrop = (captionTop - numeralBottom) / scale
            #expect(numeralDrop >= 40 && numeralDrop <= 48,
                    "numeral ink top is \(numeralDrop) pt under the writing baseline at \(size)")
            #expect(captionDrop >= 16 && captionDrop <= 24,
                    "caption ink top is \(captionDrop) pt under the numeral ink at \(size)")
            window.orderOut(nil)
        }
    }

    /// The stopped screen is one composition, not a block under the top edge (D-070): `You stopped.`,
    /// the one consequence line and the `Begin again` pill, with the group's midpoint at 33% of the
    /// paper height. Every other value is a share of the pill height, so the same ratios hold on a
    /// second, smaller sheet instead of a copied point list.
    @Test(arguments: [NSAppearance.Name.aqua, .darkAqua])
    func stoppedScreenIsOneGroupAnchoredAtThirtyThreePercent(appearance: NSAppearance.Name) throws {
        for size in [NSSize(width: 1040, height: 720), NSSize(width: 760, height: 560)] {
            let fixture = try stoppedRoom(appearance: appearance, size: size)
            let paper = fixture.paper
            let fields = descendants(of: fixture.room.view, of: NSTextField.self)
            let visible = fields.filter { !$0.isHiddenOrHasHiddenAncestor }
            let headline = try #require(visible.first { $0.stringValue == "You stopped." })
            let note = try #require(visible.first { $0.stringValue == "Draft deleted." })
            let pill = try #require(descendants(of: fixture.room.view, of: NSButton.self)
                .first { $0.title == "Begin again" && !$0.isHiddenOrHasHiddenAncestor })
            // Distances from the paper's top edge, so order, gaps and anchor read in one coordinate.
            func edges(_ view: NSView) -> (top: CGFloat, bottom: CGFloat) {
                let frame = paper.convert(view.bounds, from: view)
                return (paper.bounds.maxY - frame.maxY, paper.bounds.maxY - frame.minY)
            }
            let heading = edges(headline), line = edges(note), button = edges(pill)
            // The base is 5% of the window width, rounded and clamped to the role's 32-48 pt.
            let base = round(min(max(size.width * 0.05, 32), 48))
            #expect(abs((headline.font?.pointSize ?? 0) - base) <= 0.05,
                    "the headline is \(headline.font?.pointSize ?? 0) pt, not \(base) pt at \(size)")
            #expect(abs(pill.bounds.height - base) <= 0.5, "the pill is \(pill.bounds.height) pt tall")
            // Order under the headline: the consequence line, then the pill.
            #expect(heading.bottom <= line.top + 0.5, "the line is not under the headline")
            #expect(line.bottom <= button.top + 0.5, "the pill is not under the line")
            // The two locked gaps as shares of the base, box edge to box edge.
            #expect(abs(line.top - heading.bottom - base * 9 / 48) <= 0.5,
                    "headline to line is \(line.top - heading.bottom) pt at base \(base)")
            #expect(abs(button.top - line.bottom - base * 24 / 48) <= 0.5,
                    "line to button is \(button.top - line.bottom) pt at base \(base)")
            // One group on the room's one anchor: its midpoint at that fraction of the sheet, and the
            // same constant places the active writing line, so the group replaces the line the writer
            // was on instead of disagreeing with it (D-070).
            let anchor = ((heading.top + button.bottom) / 2) / paper.bounds.height
            #expect(abs(anchor - RoomPresentation.paperAnchorFraction) <= 0.005,
                    "the group midpoint sits at \(anchor * 100)% of the sheet")
            #expect(abs(RoomPresentation.paperAnchorFraction - 0.33) <= 0.0001,
                    "the room's anchor is no longer the locked 33% of the paper")
            // The headline's 1.1 line box, the line's own 1.6 box (the web's 15/1.6), the line and
            // pill label at 15/48 of the base, and the whole group the sum of those ratios.
            #expect(abs((heading.bottom - heading.top) - base * 1.1) <= 1,
                    "the headline line box is \(heading.bottom - heading.top) pt")
            #expect(abs((line.bottom - line.top) - base * 16 / 10 * 15 / 48) <= 1,
                    "the line box is \(line.bottom - line.top) pt, not the web's 15/1.6 box")
            #expect(abs((button.bottom - heading.top) - base * 3.2875) <= 2,
                    "the group is \(button.bottom - heading.top) pt at base \(base), not the ratio sum")
            let noteSize = try #require(note.font?.pointSize)
            #expect(abs(noteSize - FirstLineTypography.uiNSFont.pointSize * base / 48) <= 0.05)
            #expect(resolved(note.textColor ?? .clear, appearance) == resolved(FirstLineColors.paperQuietNSColor, appearance))
            // The stopped group sits on the writing sheet itself: the Wheat paper (D-069, D-073).
            #expect(paper is PaperSheetView, "the stopped group is not on the writing sheet")
            let sheet = try #require(resolved(FirstLineColors.paperNSColor, appearance))
            let ink = try #require(note.attributedStringValue
                .attribute(.foregroundColor, at: 0, effectiveRange: nil) as? NSColor)
            let noteContrast = contrast(try #require(resolved(ink, appearance)), sheet)
            #expect(noteContrast >= 7, "the line measures \(noteContrast):1 on the sheet, under 7:1")
            // The pill: a 15/48 semibold label, 20/48 sides, a full radius and the ring.
            let pillFontSize = try #require(pill.font?.pointSize)
            #expect(abs(pillFontSize - FirstLineTypography.uiSemiboldNSFont.pointSize * base / 48) <= 0.05)
            #expect(abs(fontWeight(pill.font) - NSFont.Weight.semibold.rawValue) < 0.01,
                    "the pill label is not semibold")
            let label = try #require(descendants(of: pill, of: NSTextField.self)
                .first { $0.stringValue == "Begin again" })
            let labelFrame = pill.convert(label.bounds, from: label)
            #expect(abs(labelFrame.midX - pill.bounds.midX) <= 0.5, "the pill label is not centred")
            #expect(abs((pill.bounds.width - labelFrame.width) - base * 20 / 48 * 2) <= 0.5,
                    "the pill side padding is \((pill.bounds.width - labelFrame.width) / 2) pt at base \(base)")
            #expect(labelFrame.width < pill.bounds.width, "the label overflows the pill")
            pill.displayIfNeeded()
            #expect(abs((pill.layer?.cornerRadius ?? 0) - base / 2) <= 0.5,
                    "the pill is not a full-radius pill")
            #expect((pill.layer?.borderWidth ?? 0) == 1, "the pill has no hairline ring")
            // Session chrome off: no clock and no bar on the stopped sheet, and a transparent
            // writing layer, so no caret is drawn inside the locked group (the web's wipe phase does
            // the same) while the editor keeps focus, typing and IME.
            let timer = try #require(fields.first { $0.stringValue == "1:00" })
            #expect(timer.isHiddenOrHasHiddenAncestor, "the clock is still on the stopped sheet")
            let bar = try #require(descendants(of: fixture.room.view, of: FirstLineFillBar.self).first)
            #expect(bar.isHiddenOrHasHiddenAncestor, "the session bar is still on the stopped sheet")
            let writing = try #require(descendants(of: fixture.room.view, of: NSScrollView.self).first)
            #expect(writing.alphaValue == 0, "the writing layer is still drawn under the group")
            #expect(!writing.isHidden, "the editor must keep focus and typing on the stopped sheet")
            #expect(!visible.contains { $0.stringValue.contains(":") })
            fixture.window.orderOut(nil)
        }
    }

    @Test func restartBringsTheChromeBackWithTheNewSession() throws {
        let fixture = try stoppedRoom()
        let room = fixture.room
        let bar = try #require(descendants(of: room.view, of: FirstLineFillBar.self).first)
        let beginAgain = try #require(descendants(of: room.view, of: NSButton.self)
            .first { $0.title == "Begin again" && !$0.isHiddenOrHasHiddenAncestor })
        beginAgain.performClick(nil)
        room.view.layoutSubtreeIfNeeded()
        room.viewDidLayout()
        room.view.layoutSubtreeIfNeeded()
        let fields = descendants(of: room.view, of: NSTextField.self)
        let visible = fields.filter { !$0.isHiddenOrHasHiddenAncestor }
        #expect(visible.contains { $0.stringValue == "1:00" }, "the clock did not come back")
        #expect(!bar.isHiddenOrHasHiddenAncestor, "the bar did not come back")
        #expect(abs(bar.fraction - 1) < 0.01, "a new session refills the bar")
        #expect(!visible.contains { $0.stringValue == "Draft deleted." })
        #expect(!visible.contains { $0.stringValue == "You stopped." })
        fixture.window.orderOut(nil)
    }

    /// A room wiped at nine seconds, laid out at the default 1040 x 720 window.
    private func stoppedRoom(appearance: NSAppearance.Name = .aqua,
                             size: NSSize = NSSize(width: 1040, height: 720))
        throws -> (room: SessionViewController, window: NSWindow, paper: NSView) {
        let now = MutableRoundClock(0)
        let engine = SessionEngine(now: { now.now })
        let state = licensedTestState(sessionEngine: engine,
                                      settingsStore: SettingsStore(configDirectory: tempRoot()),
                                      installIDStore: InstallIDStore(configDirectory: tempRoot()))
        state.startSession(duration: 60)
        let room = SessionViewController(appState: state)
        let window = makeWindow(room, appearance: appearance, size: size)
        let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
        let paper = try #require(editor.enclosingScrollView?.superview)
        editor.insertText("hello there", replacementRange: NSRange(location: NSNotFound, length: 0))
        now.now = 9
        room.tick()
        room.endCutAnimation()
        room.view.layoutSubtreeIfNeeded()
        room.viewDidLayout()
        room.view.layoutSubtreeIfNeeded()
        return (room, window, paper)
    }

    private func fontWeight(_ font: NSFont?) -> CGFloat {
        guard let font,
              let traits = font.fontDescriptor.object(forKey: .traits) as? [NSFontDescriptor.TraitKey: Any],
              let weight = traits[.weight] as? CGFloat else { return -1 }
        return weight
    }

    @Test func stateChangesDoNotMoveTheRoomChromeOrTheWritingAnchor() throws {
        let now = MutableRoundClock(0)
        let engine = SessionEngine(now: { now.now })
        let state = licensedTestState(sessionEngine: engine,
                                      settingsStore: SettingsStore(configDirectory: tempRoot()),
                                      installIDStore: InstallIDStore(configDirectory: tempRoot()))
        state.startSession(duration: 60)
        let room = SessionViewController(appState: state)
        let window = makeWindow(room)
        let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
        let paper = try #require(editor.enclosingScrollView?.superview)
        let timer = try #require(descendants(of: room.view, of: NSTextField.self).first { $0.stringValue == "1:00" })
        let count = try #require(descendants(of: room.view, of: NSTextField.self).first { $0.stringValue == "Type to begin" })
        let exit = try #require(descendants(of: room.view, of: NSButton.self).first { $0.title == "Esc to exit" })

        // Fixed edges only: the clock's text width changes, its right edge must not.
        func chrome() -> [CGFloat] {
            [timer.frame.maxX, timer.frame.midY, count.frame.maxX, count.frame.midY,
             exit.frame.minX, exit.frame.maxY, exit.frame.midY]
        }
        func baseline() throws -> CGFloat {
            let y = try #require(editor.currentInsertionBaseline())
            return paper.convert(NSPoint(x: 0, y: y), from: editor).y
        }
        let restChrome = chrome()
        let restBaseline = try baseline()

        editor.insertText("hello", replacementRange: NSRange(location: NSNotFound, length: 0))
        room.tick()
        room.view.layoutSubtreeIfNeeded()
        room.viewDidLayout()
        room.view.layoutSubtreeIfNeeded()
        for (index, value) in chrome().enumerated() {
            #expect(abs(value - restChrome[index]) <= 0.5, "chrome edge \(index) moved after typing")
        }
        #expect(abs(try baseline() - restBaseline) <= 1, "the writing baseline moved after typing")

        now.now = 5.6
        room.tick()
        room.view.layoutSubtreeIfNeeded()
        room.viewDidLayout()
        room.view.layoutSubtreeIfNeeded()
        for (index, value) in chrome().enumerated() {
            #expect(abs(value - restChrome[index]) <= 0.5, "chrome edge \(index) moved into the warning")
        }
        #expect(abs(try baseline() - restBaseline) <= 1, "the writing baseline moved into the warning")
        window.orderOut(nil)
    }

    /// D-136: the confirmation says what leaving loses. Nothing before the first word and nothing after the wipe;
    /// the draft while it lives. The second act stays in every case, against a slip.
    @Test func exitHintSaysWhatLeavingLoses() throws {
        let now = MutableRoundClock(0)
        let engine = SessionEngine(now: { now.now })
        let state = licensedTestState(sessionEngine: engine,
                                      settingsStore: SettingsStore(configDirectory: tempRoot()),
                                      installIDStore: InstallIDStore(configDirectory: tempRoot()))
        state.startSession(duration: 60)
        let room = SessionViewController(appState: state)
        let window = makeWindow(room)
        let editor = try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
        func shownHint() -> String? {
            descendants(of: room.view, of: NSTextField.self).first { !$0.isHidden && $0.stringValue.hasPrefix("Press Esc again") }?.stringValue
        }
        room.exitConfirmation = ExitConfirmation(window: 60)
        room.requestExit()
        #expect(shownHint() == "Press Esc again to leave.", "no words yet")
        editor.insertText("abc", replacementRange: NSRange(location: NSNotFound, length: 0))
        room.exitConfirmation = ExitConfirmation(window: 60)
        room.requestExit()
        #expect(shownHint() == "Press Esc again to leave and delete the draft.", "a live draft")
        now.now = 9
        room.tick()
        #expect(engine.phase == .failure)
        #expect(shownHint() == "Press Esc again to leave.", "armed before the wipe, the sentence turns when the draft goes")
        room.exitConfirmation = ExitConfirmation(window: 60)
        room.requestExit()
        #expect(shownHint() == "Press Esc again to leave.", "the draft is already deleted")
        window.orderOut(nil)
    }

    @Test func exitHintSharesTheExitRowBaselineAndTypeStyle() throws {
        let state = licensedTestState()
        state.startSession()
        let room = SessionViewController(appState: state)
        let window = makeWindow(room)
        // A word first: the longer confirmation, with a draft to lose, is the one the row must hold (D-136).
        try #require(descendants(of: room.view, of: AppendOnlyTextView.self).first)
            .insertText("two words", replacementRange: NSRange(location: NSNotFound, length: 0))
        room.exitConfirmation = ExitConfirmation(window: 60)
        room.requestExit()
        room.view.layoutSubtreeIfNeeded()

        let exit = try #require(descendants(of: room.view, of: NSButton.self).first { $0.title == "Esc to exit" })
        let hint = try #require(descendants(of: room.view, of: NSTextField.self)
            .first { $0.attributedStringValue.string == "Press Esc again to leave and delete the draft." })
        #expect(!hint.isHidden)

        // Same role, same type style: face, size, weight and tracking.
        let exitTitle = try #require(exit.attributedTitle)
        let hintText = hint.attributedStringValue
        let exitFont = try #require(exitTitle.attribute(.font, at: 0, effectiveRange: nil) as? NSFont)
        let hintFont = try #require(hintText.attribute(.font, at: 0, effectiveRange: nil) as? NSFont)
        #expect(exitFont.fontName == hintFont.fontName)
        #expect(exitFont.pointSize == hintFont.pointSize)
        #expect(exitFont.fontDescriptor.symbolicTraits == hintFont.fontDescriptor.symbolicTraits)
        let exitKern = try #require(exitTitle.attribute(.kern, at: 0, effectiveRange: nil) as? CGFloat)
        let hintKern = try #require(hintText.attribute(.kern, at: 0, effectiveRange: nil) as? CGFloat)
        // One footer style (D-090): sentence case everywhere, so no run of the row carries caps tracking, and the
        // label, the confirmation and the count are all 13 pt regular on one baseline and line box.
        #expect(abs(exitKern) <= 0.01, "the exit label still carries caps tracking")
        #expect(abs(hintKern) <= 0.01, "the sentence-case confirmation still carries caps tracking")
        #expect(exitFont.fontName == FirstLineTypography.smallNSFont.fontName && exitFont.pointSize == 13,
                "the footer label is 13 pt regular, like the count")

        // Same baseline: read the first ink row of each run from one rendered frame.
        // The count shares the row too, with its own type role.
        let count = try #require(descendants(of: room.view, of: NSTextField.self)
            .first { ($0.stringValue == "Type to begin" || $0.stringValue.hasSuffix("words"))
                && !$0.isHiddenOrHasHiddenAncestor })
        let rows = try firstInkRows(of: [exit, hint, count], in: room.view)
        #expect(abs(rows[0] - rows[1]) <= 1,
                "the exit label and its confirmation are not on one baseline (\(rows))")
        #expect(abs(rows[0] - rows[2]) <= 1,
                "the word count is not on the exit label's baseline (\(rows))")
        window.orderOut(nil)
    }

    /// Topmost ink row of each view's text, in one rendered frame.
    /// Each run is rendered on its own, without the paper behind it, so a dark fleck of the sheet's grain inside
    /// a run's frame is never read as the run's first ink row; the row is then placed in the root's pixel space.
    private func firstInkRows(of views: [NSView], in root: NSView) throws -> [Int] {
        root.layoutSubtreeIfNeeded()
        return try views.map { view in
            let rep = try #require(view.bitmapImageRepForCachingDisplay(in: view.bounds))
            view.cacheDisplay(in: view.bounds, to: rep)
            let scale = CGFloat(rep.pixelsWide) / max(view.bounds.width, 1)
            let frame = root.convert(view.bounds, from: view)
            let top = Int(((root.bounds.height - frame.maxY) * scale).rounded())
            for y in 0..<rep.pixelsHigh {
                for x in 0..<rep.pixelsWide {
                    guard let colour = rep.colorAt(x: x, y: y)?.usingColorSpace(.sRGB),
                          colour.alphaComponent > 0.4 else { continue }
                    let luma = 0.2126 * colour.redComponent + 0.7152 * colour.greenComponent + 0.0722 * colour.blueComponent
                    if luma < 0.6 { return top + y }
                }
            }
            throw NoRenderedText(view: String(describing: type(of: view)))
        }
    }

    /// Contiguous ink row runs in one rendered frame; a gap of at most 4 pt keeps
    /// glyph internals together and separates text lines.
    private func inkRowRuns(in rep: NSBitmapImageRep, scale: CGFloat,
                            x: ClosedRange<CGFloat>, y: ClosedRange<CGFloat>,
                            isInk: (NSColor) -> Bool) -> [(min: Int, max: Int)] {
        let x0 = max(Int(x.lowerBound * scale), 0)
        let x1 = min(Int(x.upperBound * scale), rep.pixelsWide - 1)
        let y0 = max(Int(y.lowerBound * scale), 0)
        let y1 = min(Int(y.upperBound * scale), rep.pixelsHigh - 1)
        guard x0 < x1, y0 < y1 else { return [] }
        var rows: [Int] = []
        for row in y0...y1 {
            var hasInk = false
            for column in x0...x1 {
                guard let colour = rep.colorAt(x: column, y: row)?.usingColorSpace(.sRGB),
                      colour.alphaComponent > 0.4 else { continue }
                if isInk(colour) { hasInk = true; break }
            }
            if hasInk { rows.append(row) }
        }
        var runs: [(min: Int, max: Int)] = []
        let gap = Int(ceil(8 * scale / 2))
        for row in rows {
            if let last = runs.last, row - last.max <= gap {
                runs[runs.count - 1].max = row
            } else {
                runs.append((row, row))
            }
        }
        return runs
    }

    // MARK: - Helpers

    private func assertCentred(_ control: NSControl, in content: NSView, _ label: String) {
        let rect = content.convert(control.bounds, from: control)
        #expect(abs(rect.midX - content.bounds.midX) <= 1, "\(label) is not centred in the card content")
    }

    private func makeWindow(_ controller: NSViewController,
                            appearance: NSAppearance.Name = .aqua,
                            size: NSSize = NSSize(width: 1040, height: 720)) -> NSWindow {
        let window = NSWindow(contentRect: NSRect(origin: .zero, size: size),
                              styleMask: [.titled, .resizable], backing: .buffered, defer: false)
        window.appearance = NSAppearance(named: appearance)
        window.contentViewController = controller
        window.setContentSize(size)
        NSApp.activate(ignoringOtherApps: true)
        window.makeKeyAndOrderFront(nil)
        controller.view.layoutSubtreeIfNeeded()
        controller.viewDidAppear()
        controller.view.layoutSubtreeIfNeeded()
        WindowKeeper.windows.append(window)
        return window
    }

    private func makeEditor() -> (AppendOnlyTextView, DenyCounter) {
        let editor = AppendOnlyTextView(frame: NSRect(x: 0, y: 0, width: 600, height: 400))
        editor.configureSessionTypography()
        let counter = DenyCounter()
        editor.onDeny = { counter.count += 1 }
        return (editor, counter)
    }

    private func trialState(used: Int) throws -> AppState {
        let root = tempRoot()
        var settings = AppSettings.defaultValue
        settings.trialSessionsUsed = used
        let store = SettingsStore(configDirectory: root)
        try store.save(settings)
        return AppState(settingsStore: store, licenseClient: MockLicenseClient(),
                        checkoutClient: MockCheckoutClient(), installIDStore: InstallIDStore(configDirectory: root),
                        productID: "prod_mock")
    }

    private func tempRoot() -> URL {
        FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    }

    private func contrast(_ a: NSColor, _ b: NSColor) -> CGFloat {
        func luminance(_ color: NSColor) -> CGFloat {
            func channel(_ c: CGFloat) -> CGFloat { c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4) }
            return 0.2126 * channel(color.redComponent) + 0.7152 * channel(color.greenComponent)
                + 0.0722 * channel(color.blueComponent)
        }
        let (la, lb) = (luminance(a), luminance(b))
        return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
    }

    private func resolved(_ color: NSColor, _ appearance: NSAppearance.Name) -> NSColor? {
        var result: NSColor?
        NSAppearance(named: appearance)?.performAsCurrentDrawingAppearance {
            result = color.usingColorSpace(.sRGB)
        }
        return result
    }

    private func descendants<T: NSView>(of view: NSView, of type: T.Type) -> [T] {
        view.subviews.flatMap { child in
            ((child as? T).map { [$0] } ?? []) + descendants(of: child, of: type)
        }
    }
}

@MainActor
private enum WindowKeeper {
    static var windows: [NSWindow] = []
}

private final class MutableRoundClock {
    var now: TimeInterval
    init(_ now: TimeInterval) { self.now = now }
}

private struct NoRenderedText: Error, CustomStringConvertible {
    let view: String
    var description: String { "no rendered text found in \(view)" }
}

private final class DenyCounter {
    var count = 0
}

@MainActor
private func sameRGB(_ a: NSColor, _ b: NSColor) -> Bool {
    let (x, y) = (a.usingColorSpace(.sRGB), b.usingColorSpace(.sRGB))
    return x != nil && x == y
}

