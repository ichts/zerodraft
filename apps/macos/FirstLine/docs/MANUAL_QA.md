# macOS manual QA record

Use the batch-specific window checks in `WRITEITDOWN_PLAN.md` for current acceptance. The checklist below records the historical Zero Draft baseline and is not a release gate; dated records follow it.

## 2026-12-02: Real-window QA for D-136 (the exit confirmation says only what is true), cua-driver 0.68.0

- `scripts/qa-window.sh` on an ad-hoc package of main (`WID_APP_OUTPUT` under the project's scratch directory), on the Mac
  mini, system appearance dark: **QA PASS, 165 stages**. Measured silence: standard warn 5.590 s / wipe 8.356 s,
  strict 2.383 s / 5.140 s, relaxed 8.850 s / 12.518 s.
- The exit confirmation, read from the AX tree: the empty trial room and the wiped room show `Press Esc again to leave.`;
  a room with typed input shows `Press Esc again to leave and delete the draft.`
- Rig: cua-driver had moved from 0.28 to 0.68. `get_window_state` now returns the element list only with `tree_format`
  `both`, and element tokens live in a named session, so the scripts pass one session label on every call.

## 2026-11-29: Recorded DMG acceptance of Write-It-Down-1.2.dmg (build 3): accepted

- `scripts/vm-journey.sh dist/Write-It-Down-1.2.dmg` on the Mac mini's Tart guest (macOS 26.6.2, VirtualMac2,1,
  1440x900), under `fmlock vm`, artifact SHA-256 `d8a528d7479a4d8018edd701c0191c67ab4032e05a0b679341ee8f42cabcc1de`:
  assertions failed 0, recording 116.12 s with 311 frames and no dropped capture, analysis complete (41 findings, no
  model), panel 6/6 lenses complete, `verdict: accepted`, `sign_off: accepted`.
- Covered: DMG signature, staple and Gatekeeper; install by copy; the quarantined first launch answered with a real
  click; the three free sessions (exit, silence wipe, the real one-minute deadline with the exact kept draft and
  `Copy text`); activation against the loopback fixture; three licensed relaunches with no activation frame.
- Rig: the first three runs failed before the app could be read, because macOS's 30-day "bypass the private window
  picker" alert for the guest's capture binary covered the window. The captain approved it once in `wid-golden` on
  2026-11-29 (valid until about 2026-12-29); a scripted renewal of the approval record did not hold and was removed.
- The panel's findings (needs work on every lens) are listed in TASKS.md section L for 1.2.1; none blocks sign-off.

## 2026-11-28: Real-window QA on main after D-130/D-131 (calm palette, vermilion red), cua-driver 0.28.2

- `scripts/qa-window.sh .qa-run/out` (full run, no `WID_QA_LICENSE_ONLY`), on the Mac mini under `fmlock swift`, system
  appearance dark: **QA PASS, 147 stages**. Measured silence: standard warn 5.782 s / wipe 8.434 s, strict 2.402 s /
  5.583 s, relaxed 8.553 s / 12.695 s.
- Inspected: fresh home (`3 free sessions left.`), typed room, standard warn (vermilion `3`, caption), wipe (`You
  stopped.` group), exhausted-trial activation, licensed card, offline licensed room, refunded activation with its red
  line. No clipping, overlap or misalignment.
- Script fixes this run needed (item 43, 47, 48): the 3 trial sessions' Begin token is `Begin` (cua-driver reads the
  title, not `Begin writing`); `scripts/cua-ready.sh` starts a stopped daemon instead of reporting a missing grant
  (the grants date from 2026-10-20); cua-driver 0.28 lists only actionable rows, so the count prompt, the warn
  numeral/caption and the exit confirmation are asserted on screen here and their placement stays with
  `RoundThreeTests.warningInkSitsUnderTheWritingLine`, `exitHintSharesTheExitRowBaselineAndTypeStyle` and
  `emptyCaretAndCountPromptShareTheInsertionColumnWithTheFirstGlyph`.
- NOT EXERCISED: the light appearance (the window follows the system, which was dark), the signed DMG, a real purchase.

## 2026-10-29: The review's Mac defects (D-076); content snapshots only, real-window recording PENDING

Batch record for D-076 (kept block axis, writing-line anchor from the first layout pass, licence card,
Settings grid, rules sheet scale, picker and activation copy, COPIED width floor). No window was driven
on this machine's GUI; the evidence is the real-AppKit snapshot suite (`WID_SNAPSHOT_DIR=... swift test
--filter SnapshotTests`, content snapshots, not live window captures) and the geometry assertions in
`DesignReviewFixesTests`, which fail on the previous build with the numbers recorded in
`docs/wid-mac-behavior.md` (Measured changes). `swift test` from `apps/macos/FirstLine/` ran 336 tests in
29 suites and passed with its one known issue (case 53, unchanged). The test host process occasionally
exits early with status 0 and no summary when other lanes run GUI work on the machine (it also did on
`origin/main`); a run only counts when it prints `Test run with`. A real-window pass of the kept,
Settings, activation and rules screens is pending independent acceptance. Item 8 of the review (a caret on
the wiped room) is superseded by D-070 and not implemented.

## 2026-10-26: The stopped screen's composition (D-070), the rig checks, and a recorded VM launch run; the in-guest stopped screen stays PENDING

Batch record for the stopped-screen composition (one group at 33% of the paper, anchored by its midpoint,
with the pill height as the base: gaps 9/48 and 24/48, line and pill label 15/48, sides 20/48) and for
the exhausted-trial announcement. Entry point for the GUI evidence is the recorded VM rig on main;
nothing ran on this machine's GUI screen.

- Build: `scripts/package-app.sh --adhoc` built the universal ad-hoc bundle at
  `apps/macos/FirstLine/dist/Write It Down.app` (codesign valid, satisfies its Designated Requirement).
- Focused Swift checks (from `apps/macos/FirstLine/`): `swift build` exit 0;
  `swift test --filter "RoundThreeTests/stoppedScreenIsOneGroupAnchoredAtThirtyThreePercent|RoundThreeTests/restartBringsTheChromeBackWithTheNewSession|RoomTests/stoppedScreenStatesTheDeletionAndTakesTheChromeOff|RoomTests/stoppedScreenAnnouncementCarriesTheUnusedTime|RoomTests/stoppedScreenAnnouncementAnnouncesTheTrialEndAtTheLastWipe|TrialReleaseTests/wipedSessionRestartSpendsAnotherButLastWipeDoesNotSellImmediately|TrialReleaseTests/exhaustedFailureRestartOpensActivation|ReviewRoundTests/emptyCaretAndCountPromptMatchAfterAWipe|RoomTests/keptReceiptNamesTheDurationAndCount"`
  exited 0 with 9 tests in 4 suites passed. The geometry test runs in light and dark at 1040x720 and at
  a 760x560 sheet, where the base is 38, and asserts the base itself (48 at 1040x720, 38 at
  760x560), the 0.33 anchor, the 9/48 and 24/48 gaps, the
  headline's 1.1 box, the 15/48 line and pill label from the typography tokens, the pill at the base
  height and its 20/48 sides, so a copied constant cannot pass. `swift test` in full and the root web
  suites were not run in this round.
- Rig boundaries: `python3 apps/macos/FirstLine/scripts/test-vm-rig.py` printed
  `test-vm-rig: 16 of 16 checks passed` and exit 0. It drives the analyser, clip origin, panel answer
  validation, lens summary, launchd shim, design panel and tracked-bytecode guards with their
  known-broken states; it does not run a GUI or the app.
- Recorded VM run (app mode):
  `bash apps/macos/FirstLine/scripts/vm-journey.sh apps/macos/FirstLine/dist/Write It Down.app <evidence-dir>`
  on 2026-10-26 cloned `wid-golden`, booted it headless, installed the local bundle inside the guest the
  way the DMG payload is installed, activated it with the disposable signed fixture and relaunched it
  three times. Verdict `accepted`, 0 failed assertions (0 outside a declared defect), 11 timestamped
  steps, 90 recorded frames over 48 s with the largest gap 1678 ms, an assembled `screen.mov` of 48.32 s,
  analysis complete with 20 findings, six lenses complete and `sign_off: accepted`. The evidence is
  `~/wid-vm/evidence/20261026-195335/` (copied to
  `~/.no-mistakes/evidence/01M5WPAKD4X255G03M1DF3HZN1/vm-app-20261026-195335/`); `summary.json`,
  `acceptance.txt`, `notes.md`, the launch watchers and `screen.mov` carry the run's own numbers.
- What that run proves: a locally built, ad-hoc bundle installs and launches inside the guest under a
  clean home, a signed fixture license activates, and three licensed relaunches open the licensed home
  without ever showing the activation card; the input is real HID and the recording is continuous.
  What it does not prove: the stopped screen or the three-session trial journey (app mode runs only the
  licensed-launch proof), the shipped DMG, a genuine purchase, or a real-window capture of the stopped
  composition. The stopped-screen geometry evidence in this round is the AppKit content-snapshot and
  frame-geometry tests above, not a window recording.
- PENDING, stopped-screen composition inside the guest: the three-session journey that reaches the
  stopped screen is the DMG branch of the rig, which asserts codesign, stapler and spctl on the disk
  image and the installed app, so an ad-hoc build cannot enter it. `scripts/release-dmg.sh` refuses
  this branch (a staging release requires an empty checkout and license configuration, and a release
  requires a `CFBundleVersion` above the last released build), and `scripts/dmg-journey.sh` additionally
  needs an approved GUI machine and the clean-login evidence directory. The exact release-gate command
  that closes this line is
  `bash apps/macos/FirstLine/scripts/vm-journey.sh <notarized-dmg> <evidence-dir>`; until it runs on the
  next signed DMG, no window or video acceptance of the stopped screen is claimed.

## 2026-10-26: The app bundle carries only the shared type set (D-057)

The app no longer ships `IBMPlexMono-Regular.ttf` (135,580 B) or its OFL text. No token resolved to the
face after the machine mono chrome layer was retired, and the web retired its last references in the same
decision. Nothing a writer sees changes: every role was already Newsreader, Zhuque Fangsong or the system
sans, so there is no new window capture to take and no real-window check is pending. `SnapshotTests`
still renders every surface in light and dark inside the same run.

- `swift build` and `swift test` from `apps/macos/FirstLine/`: build clean, test run exit 0.
- New guard `TypographyParityTests` (6 tests, green): every role resolves to the shared face; the target's
  `Sources/FirstLine/Resources` directory (what ships; the incremental debug bundle can keep stale files,
  which `scripts/package-app.sh` prunes from the packaged app) carries only Newsreader upright and
  italic, Zhuque Fangsong and their two OFL texts; the writing
  font's CJK cascade is `ZhuqueFangsong-Regular`; the clock is 15 pt semibold with digits that do not
  change width; the kept heading is `NewsreaderRoman-Medium` with no kern while the receipt keeps
  0.26 pt (0.02 em); and every shared role's advance matches `writeitdown/qa/shared-type-baseline.json`
  within 0.05 % (measured agreement 0.005 %).
- Planted divergence, run and recorded: setting the clock back to 16 pt proportional and the kept
  heading back to regular Newsreader fails four of the six - `theClockUsesTabularDigitsAtTheMacsSize`
  (16 vs 15, and 2.836 pt of width drift between `1:00` and `0:59`), `everyTypeRoleResolvesToTheSharedSet`,
  `keptHeadingAndReceiptCarryTheMacsTracking`, and `sharedRolesAdvanceLikeTheWeb` (386.277 vs the
  baseline's 395.869). The plant was removed; the committed tree is green.
- Repaired in passing: `EditorFocusTests.movementCommandsDenyAndKeepCaretAtEnd` and
  `imeMovementStaysWithinMarkedRange` were red on `main`. Both built a detached `AppendOnlyTextView`
  that never had the room's `onDeny` wired, so the engine recorded no deny (`engine.lastDenyAt` nil).
  They now use the editor the controller builds; no product code changed.

## 2026-10-25: A frozen screen fails the run even when a step is stamped inside it, and a real recorded run on the mini under that rule

Validation round for the recorded-acceptance rig, on the Mac mini (Mac16,10). The rig is unchanged in shape;
this round closes two review findings against it and drives the real signed 1.0 artifact end to end.

- The `recording-stall` assertion no longer has an escape hatch. The analyser used to excuse a frozen window
  whenever any `steps.tsv` stamp fell inside it, and the guest stamps steps on its own schedule whether or not
  the screen moved, so a 74.8 s stream whose every frame delta was 0.000 was accepted as a working run. A frozen
  screen of 20 s or more now always fails, and a step stamped inside the window is named in the finding as a
  capture of that same frozen screen. Shorter static stretches stay informational.
- Executable proof, with its known-broken state: `python3 apps/macos/FirstLine/scripts/test-vm-rig.py` added one
  check (`a frozen screen fails even when a step is stamped inside it`), 15 of 15 checks pass. The check fails
  on the pre-fix analyser - restoring the `and not covered` condition in a scratch copy of the scripts makes it
  report `a recording whose screen never changed was accepted (steps-inside-the-window)` - so it reopens the
  finding if the excuse comes back. The check runs the real analyser on a 75 s single-frame stream twice, with
  three step stamps inside the window and with no `steps.tsv` at all, and requires the same rejecting verdict
  from both.
- Host-level proof: the same 74.8 s all-static bundle driven through the real `vm-journey.sh` with a simulated
  guest (no VM, nothing on the mini's own screen) ended `verdict: rejected` and exit 1 with
  `FAIL [recording-stall] the screen did not change at all for 74.8 s; a recorded step sits inside it, which is
  a capture of the same frozen screen and no proof of progress`, against `verdict: accepted` from the pre-fix
  analyser on the identical bundle.
- Review report: a finding's window cell now prints offsets from the recording's first captured frame
  (`+0.00 s -> +74.80 s`) instead of a raw epoch pair, and the arrow is no longer double-escaped into literal
  `&rarr;` text. `test-vm-rig.py` asserts the rendered report carries the offsets and no double-escaped entity;
  the rendered report was also captured and read at desktop width.
- Real run, shipped `Write-It-Down-1.0.dmg`
  (`5b8483bd210e5f4c697265fad0c447b4bc88b9265a1999bd9a7566be74bf4bc4`) on the mini: clean clone, DMG installed
  inside the guest, real HID input, one continuous recording of 125.52 s over 367 captured frames (largest frame
  gap 892 ms), 31 deterministic findings. Every product assertion passed except the artifact's declared known
  defect, which reproduced (`licensed-launch-no-activation-page`, a 181 ms activation card during a licensed
  launch). `recording-gap` and `recording-stall` both passed under the strict rule, so it does not misfire on a
  real run. Verdict `accepted-with-declared-defect`, 0 failures outside the declaration, therefore not a pass.
- Declared capability gap, not a panel pass - six-lens review on that run: not run. The panel is implemented and
  wired as the run's last stage (`scripts/design-panel.sh`, invoked by `scripts/vm-journey.sh` on its own bundle),
  and no reviewer route answers on this host: the four `anthropic/*` candidates answered `rate_limit_error` on
  all four attempts each, `openai-codex/gpt-5.5` is not served for this account, `openai-codex/gpt-6-astra`
  reported its usage limit, and `openai/gpt-4o` and `openai/gpt-5.1` returned WebSocket errors;
  `panel/model-probes.tsv` records each candidate with its exact error. The bundle therefore records
  `panel_not_run: no reviewer model answered`, `sign_off: blocked` and the exact re-run command, and the run
  exits 79 rather than signing off. Sign-off is blocked rather than accepted, and a released build still needs
  a real six-lens run; this bundle is not that run. Re-running the panel with the only route that answers here
  (`deepseek/deepseek-flash`) reviewed all six flagged clips and 26 vision checks but could not produce a lens
  answer: the route's own image loop exceeded the request-body limit (`413 ... length limit exceeded`) and left
  hundreds of megabytes of stream per lens, so that attempt was stopped and the record keeps "panel not run".
- NOT RUN: a clean six-lens sign-off (no reviewer route on this host), the declared-defect acceptance outcome
  (it is recorded only once the review completes, so this run's 79 is correct), the `.app` licensed-launch mode,
  real purchase and payment, and any Finder install or first launch outside the prepared VM image.

## 2026-10-25: Recorded VM run of the shipped 1.0 DMG (declared defect, not accepted), and the launch-flash fix proven live

Recorded acceptance now runs on the Mac mini inside a Tart macOS virtual machine: the guest boots headless, the
DMG is installed inside it the way a person installs it, the app is driven with CGEvent keyboard and mouse input,
and the guest screen is captured as a timestamped frame stream that the host assembles into one continuous
`screen.mov`. The Mini's own screen, login keychain and signing identity are never used.

- Entry point: `bash apps/macos/FirstLine/scripts/vm-journey.sh <dmg> <evidence-directory>` (from the repository
  root, on the Mini). `scripts/vm/prepare-guest.sh` prepares the golden image once. The run's last stage invokes
  `scripts/design-panel.sh` on its own bundle, so the six-lens review lands in the same evidence directory; a
  bundle without a completed review is recorded as "panel not run" with the exact re-run command and the run
  exits 79 instead of signing off. `python3 apps/macos/FirstLine/scripts/test-vm-rig.py` re-checks the rig's
  shared boundaries (answer validation including lens identity, the required lens names, clip origin, frame
  alignment, the report's recording metadata, and that no bytecode cache is tracked anywhere in the
  repository index) without a VM.
- PASS, shipped `Write-It-Down-1.0.dmg` (`5b8483bd210e5f4c697265fad0c447b4bc88b9265a1999bd9a7566be74bf4bc4`):
  signature, notarization ticket and `spctl` acceptance of both disk image and installed app; clean-clone install
  with the browser-download quarantine flag and the Gatekeeper first-launch question answered by a real click;
  first launch on the untouched 3-of-3 free trial; session 1 typing and the two-act exit back to 2 of 3; session 2
  silence wipe with the restart receipt and a zeroed count; session 3 written through a real one-minute deadline
  with the exact kept draft, the `1 MINUTE. N WORDS.` receipt, COPY TEXT flipping to COPIED and the exact
  clipboard contents; RUN IT AGAIN reaching the activation page with no writable editor left. One continuous
  `screen.mov` of 125.52 s over 367 captured frames, largest frame gap 892 ms.
- DECLARED KNOWN DEFECT on that artifact, reproduced twice in one bundle: `licensed-launch-no-activation-page`.
  On a licensed Mac whose trial is spent, the launch presented the activation card until the license revalidation
  returned, because entitlement required that no validation be in flight and the launch validation always starts
  in flight. Both the guest's launch watcher (a 50 ms AX read armed before the process exists) and the
  deterministic analyser saw it: the first frame of the relaunch was the unlicensed card, the licensed home
  followed 184 ms later against the loopback fixture. Fixed on main by PR 62
  (https://github.com/ichts/zerodraft/pull/62). The rig excuses exactly that assertion id on exactly that
  artifact checksum, prints the declaration in `acceptance.txt` and in the bundle's `notes.md`, and fails the run
  if the assertion passes with the declaration still in place. This artifact's run keeps `panel_not_run` and
  `sign_off: blocked` because its six-lens panel did not run, so it ends 79; `writeitdown/README.md` owns the
  exit-code contract. This artifact is therefore not a release acceptance. The analyser keys that id to the
  licensed relaunch streams alone, so no other launch stream can borrow the declaration.
- PASS, fix proven live: a locally built `.app` from current main (ad-hoc signed by `scripts/package-app.sh`,
  the app sources at that commit, no Developer ID, no notarization) installed into a fresh clone and driven by the
  same launcher, activated against the loopback fixture, then relaunched three times with the watcher armed. All
  three relaunches went straight to the licensed home; zero activation frames; verdict `accepted`.
- PASS, deterministic analysis with a known-broken-state proof: `scripts/vm/analyse-recording.py` reproduces the
  1.0 launch flash from the 1.0 launch frames ("a forbidden surface appeared for 184 ms during launch") and
  passes on the same frames with that state removed; a 5.3 s capture gap and a frozen screen over 20 s each fail
  the run, and a gapped or truncated frame stream fails before the verdict. Both recorded bundles ran the
  deterministic pass: their `findings.json` recorded no analyser error, and the 1.0 bundle's recorded findings
  include the transient launch surface that failed the launch assertion. Neither bundle contains an `analysis:`
  line in `acceptance.txt`, because both were recorded before this change; every bundle recorded from this
  change on writes that one line, read from the panel's own derived status, next to the launch assertions and
  the six-lens result.
- NOT RUN: the offline re-verification and revocation paths of case 58, real purchase and payment, and any
  Finder install or first launch outside the prepared VM image. No claim is made for those here.

## 2026-10-25: The update gate follows a live writing session

Fourth review round on the same branch. No DMG build, notarization, upload, deployment or merge was
performed.

- The gate is one predicate, `AppState.isWritingSessionActive`: the Session room in any phase, or a
  session that keeps running after the writer opens Settings. Every presentation entry point uses it:
  the menu command, the scheduled-check path, the deferred return on surface change or app
  activation, and every standard-driver hook. D-042 records the rule and supersedes D-041's
  surface-only gate wording.
- `sparkle-key.py` detects whether `openssl` can derive Ed25519. macOS ships LibreSSL, which cannot,
  so it prints a warning naming that limit and uses the built-in RFC 8032 derivation instead of
  failing, skipping or silently passing the key-pair proof.
- `test-release-config.py` derives the expected payload names from the tracked
  `CFBundleShortVersionString` instead of hardcoding 1.1, so the release gate survives the 1.2 bump.
- The root `AGENTS.md` update paragraph now points at D-041/D-042 and describes the live-session gate.

Evidence:

- `swift test --filter Update`: 18 tests in 6 suites passed, including the new
  `settingsDoesNotOpenTheGateWhileTheSessionRuns` (start a session, defer a scheduled update, open
  Settings: no presentation request is taken and the deferred update survives; it is taken once after
  the session ends) and `theRoomSurfaceAloneHoldsTheGate`.
- `python3 scripts/test-release-config.py`: PASS (exit 0) on macOS with Homebrew OpenSSL on PATH and,
  for the key gate, with a stub `openssl` on PATH that answers `unable to load key: unsupported
  algorithm`; the fallback still matches the RFC 8032 seed/public vector and prints the
  `built-in RFC 8032` warning. Payload assertions now read the version from the plist.
- Not run: a full `scripts/release-dmg.sh` (needs the Developer ID identity and notary), the whole
  `swift test` suite (the two pre-existing EditorFocusTests failures are unrelated), and every
  real-window Sparkle behaviour below.

## 2026-10-25: Immutable update payload URLs, portable framework lookup, feed path

Third review round on the same branch. No DMG build, notarization, upload, deployment or merge was
performed.

- The update payload name now carries the build number (`WriteItDown-<version>-<build>.zip`), defined
  once in `scripts/update-payload-name.sh` and used by both `release-dmg.sh` (writer) and
  `publish-appcast.sh` (looker-up). A rebuild that only raises `CFBundleVersion` therefore gets a new
  URL, so the host's `max-age=31536000, immutable` rule on `/download/updates/*` stays honest.
- `package-app.sh` finds a misplaced `Sparkle.framework` with POSIX `find` primaries piped to
  `head -n 1` instead of `-maxdepth`/`-quit`, which macOS 14's BSD find does not provide.
- `writeitdown/README.md` now states the upload mapping: `dist/updates/appcast.xml` goes to
  `download/appcast.xml`, while the payload ZIP and deltas go to `download/updates/`.

Evidence:

- `python3 scripts/test-release-config.py`: PASS (exit 0). It now also executes
  `scripts/update-payload-name.sh` for builds 2 and 3 of version 1.1 (`WriteItDown-1.1-2.zip` and
  `WriteItDown-1.1-3.zip`) and proves `publish-appcast.sh` refuses a directory holding only the
  version-only `WriteItDown-1.1.zip`, naming the expected build-qualified payload. Known-broken
  proof: the same test fails on `66f673c` because that publish step accepts the version-only name.
- Real Sparkle 2.10.0 tools (pinned artifacts, read-only) with a disposable RFC 8032 key: two
  ad-hoc-signed apps with the same `CFBundleShortVersionString` 1.1 and builds 2 and 3 were zipped
  under the names the helper prints. `scripts/publish-appcast.sh` exited 0 for both and wrote
  enclosures `.../updates/WriteItDown-1.1-2.zip` and `.../updates/WriteItDown-1.1-3.zip`, so the
  enclosure URL changes with the build while the feed and enclosure signatures still verify.
- `node writeitdown/release-check.mjs --download`: PASS both before and after the rename; the
  download page names only the DMG and its checksum, so payload renames cannot change its facts.
- Framework fallback: the exact command from `package-app.sh` resolves
  `.build/apple/Products/Release/Sparkle.framework` in a fixture tree.
- Not run: a full `scripts/release-dmg.sh` (needs the Developer ID identity and notary), `swift
  build`/`swift test`, and every real-window Sparkle behaviour below.

## 2026-10-25: Fail-closed release gates and library-backed key derivation

Second review round on the same branch head. No window journey, DMG build, upload, deployment or
merge was performed.

- `release-dmg.sh` parses `dist/updates/last-build.txt` strictly: after stripping at most one
  trailing newline the whole content must match `^[0-9]+$`, and a missing, unreadable or non-numeric
  record refuses the release. `--staging` stays outside the comparison because it records no build,
  and its mode check is still the only way to reach that branch.
- `release-check.mjs` now refuses a DMG link whose file name does not carry its version as
  `Write-It-Down-<version>.dmg`; previously that made the release-note version comparison fall
  through and accept any newer note.
- `Info.plist` sets `SUSignedFeedFailureExpirationInterval` to 0, so a failed feed-signature check is
  never retried in Sparkle's 20-day "safe mode". `release-dmg.sh` requires exactly that value and
  `UpdateTests` asserts it.
- `scripts/sparkle-key.py` wraps an exported 32-byte seed as PKCS#8 and asks `openssl pkey` for the
  public half, removing the hand-written Ed25519 arithmetic; the 96-byte Sparkle export still reads
  its trailing public key directly.
- `scripts/publish-appcast.sh` tool lookup is only `.build/artifacts/sparkle/Sparkle/bin` (after
  `swift package resolve`) or `WID_SPARKLE_BIN`; the host `/Applications` candidate is gone.
- `python3 scripts/test-release-config.py`: PASS (exit 0), now also covering a zero interval, a
  missing interval, empty/partly numeric/unreadable/missing `last-build.txt`, and the staging
  exemption with a record holding the same build number (2). Known-broken proof: the same test
  fails on commit `e87bf5a` at the partly numeric records (`v2`, `12abc`, `2 (build)`, `2\nextra`)
  and the missing-record case, which it treated as a first release and packaged.
- `node writeitdown/release-check.mjs --download`: PASS on the current page. Known-broken proof: a
  page whose DMG link is renamed to `Write-It-Down.dmg` passes the previous checker and is refused by
  this one with `DMG URL: the file name does not carry the version`.
- Not run: `swift build`/`swift test` (the Swift changes are plist data plus two assertions),
  notarization, real-key signing, and every real-window Sparkle behaviour below.

## 2026-10-25: Signed appcast feed, key-pair gate, staging and page-version gates

Review round on `fm/wid-autoupdate-mini` (base `5964110`) that closes four release-path defects. No
window journey was run, and no DMG, upload, deployment or merge was performed.

- Client: `Info.plist` now sets `SURequireSignedFeed` and `SUVerifyUpdateBeforeExtraction` together
  (Sparkle 2.10.0 refuses to start an updater that sets the first without the second).
- Generator: `scripts/publish-appcast.sh` proves the signing key's public half equals
  `SUPublicEDKey` through the new `scripts/sparkle-key.py` before generating anything, and after
  generation verifies the embedded feed signature (`sign_update --verify appcast.xml`) as well as the
  enclosure. The script resolves the pinned Sparkle tools from
  `.build/artifacts/sparkle/Sparkle/bin` (running `swift package resolve` when absent) or from
  `WID_SPARKLE_BIN`; it uses no other copy.
- Gates: `release-dmg.sh` refuses a release whose plist lacks the signed-feed policy and no longer
  applies the build-number increase to `--staging`; `release-check.mjs` refuses a release note that
  announces a version newer than the linked DMG unless it is marked `data-launch-pending`, and
  refuses that mark once its version is the linked download. The download page keeps its 1.0 facts
  and states that 1.1 is not released yet.
- `python3 scripts/test-release-config.py`: PASS (exit 0). It now also covers the two policy keys,
  staging with an existing `dist/updates/last-build.txt` set to 2, the Ed25519 public-key derivation
  (RFC 8032 seed/public vector, 96-byte export), and `publish-appcast.sh` refusing a mismatched key
  before `generate_appcast` runs. Known-broken proof: the same test fails on `7932fe0`'s
  `release-dmg.sh` at the `SURequireSignedFeed` case, and fails with
  `CFBundleVersion 2 is not greater than the last release (7 ...)` when only the staging boundary is
  reverted.
- Real Sparkle 2.10.0 tools (read-only pinned artifacts) with a disposable RFC 8032 key in `/tmp`:
  an app declaring the signed-feed policy produced a feed with a `sparkle-signatures` block;
  `sign_update --verify appcast.xml` exited 0; changing `minimumSystemVersion 14.0` to `14.1` made it
  exit 1. The same app without the policy produced no signature block and verification reported
  "Is the appcast signed?". A full `scripts/publish-appcast.sh` run exited 0 on the signed bundle and
  exited 1 on the unsigned one, which is the pre-fix failure mode.
- `node writeitdown/release-check.mjs --download`: PASS on the current page. The pre-fix page
  (`7932fe0`) passes the pre-fix checker (exit 0) and is refused by the new one ("the note announces
  1.1 but the download is 1.0"). `writeitdown/qa/mac.spec.mjs` gained four rejection cases; the four
  inputs were executed against `release-check.mjs` directly and each was blocked with its expected
  message. `npx playwright test` was not run in this round because `writeitdown/node_modules` is not
  installed here.
- Not run: `swift build`/`swift test` (the Swift change is `Info.plist` data only), notarization,
  real-key signing, and every real-window Sparkle behaviour listed below.
- Correction to the 2026-10-25 Sparkle record below: that run's feed was **not** signed, because the
  bundle did not declare `SURequireSignedFeed` yet; the signature verified there was the ZIP
  enclosure's. The feed signature is first proven in this record.
## 2026-10-25: Release artifact for the aligned room and the split-W logo

- Source: `origin/main` commit `1446b4af694e31f08d019f6fece189702e6ebfa7` (the merged writing-room/After alignment and split-W logo PRs), in a fresh clone on the Mac mini, built with `scripts/release-dmg.sh` (configured release, not `--staging`). Signing and notarization ran in the captain's own unlocked terminal on that Mac; an SSH session with a locked login keychain cannot sign.
- Air verification of the copied artifact `Write-It-Down-1.0.dmg` (8117026 bytes, SHA-256 `5b8483bd210e5f4c697265fad0c447b4bc88b9265a1999bd9a7566be74bf4bc4`): Developer ID Application: Ziying WANG (4BNUMV44F8), hardened runtime, `Notarization Ticket=stapled`; `codesign -dv` shows that ticket embedded, and `xcrun stapler validate` plus `spctl -a -t open --context context:primary-signature` accepted the disk image. The mounted app verifies `codesign --verify --deep --strict`, carries its own stapled ticket, and `spctl -a -t exec` accepts it as `Notarized Developer ID`; `lipo -archs` reports `x86_64 arm64`.
- Read-only mount confirms the release configuration: service `https://licenses.writeitdown.app`, product `prod_VUeTDTehcGAqJK`, base64 Ed25519 public key `ZjyVb5Twq4UPWjattEuyWZdSr0nsAYslV41RJtFtBsw=`, checkout `https://writeitdown.app/mac.html`, `$4.99`, version 1.0 (build 1), copyright Trefoil Studio.
- Not run: `scripts/dmg-journey.sh` (needs an approved GUI test machine plus the clean-login evidence directory), any real-window session, and any Finder install or activation. Installed-DMG TEST acceptance remains pending with the maintainer; this record makes no GUI, purchase or payment claim.

## 2026-10-25: Sparkle 1.1 auto-update, release signing fix, no real-window acceptance

This batch adds Sparkle 2.10.0 (opt-in checks, room guard), fixes the release signing so Sparkle's
plain-Mach-O helpers are Developer ID signed, and adds the appcast/ZIP release path. No native window
journey was run here: this machine has Command Line Tools only (no Xcode, so no universal build) and
no Developer ID identity, and GUI journeys are prohibited on the Mini.

- `swift build`: pass. `swift test`: 299 tests, with exactly the two failures that already fail on the
  pristine base commit `1446b4a` (`EditorFocusTests.movementCommandsDenyAndKeepCaretAtEnd` and
  `EditorFocusTests.imeMovementStaysWithinMarkedRange`, both `engine.lastDenyAt == nil`): a headless
  CLI test process has no active app, so `NSApp.sendAction` never delivers the movement command to the
  editor. Proven pre-existing by stashing this batch and running the same filters. New and changed
  tests pass: `UpdatePolicyTests`, `SettingsUpdateTests`, `UpdateMenuTests`, `SnapshotTests`.
- Captures (`WID_SNAPSHOT_DIR`, 1040x720 AppKit content snapshots, not live windows):
  `settings-updates-light.png` and `settings-updates-dark.png`. Inspected: the `Updates` section header
  aligns with the `Appearance` header's left edge; the checkbox box shares that edge; the label uses
  the same 13 pt control style as `Fullscreen focus`; the 28 pt section rhythm is unchanged above and
  below; About now reads `Version 1.1` from the tracked `Info.plist`. No text is clipped, no row
  shifts when the section is absent (bare executable) and `settings-light.png` is unchanged.
- Release tooling proof without Xcode, in `/tmp/wid-sparkle-proof` (disposable): a universal app was
  assembled by hand (arm64 and x86_64 lipo'd, Sparkle.framework via `ditto`), signed with
  `Apple Development: Ziying WANG (N42F4QZ48V)` through `scripts/sign-nested.sh`. The team gate passes
  (`4BNUMV44F8` on the app, framework, Updater.app, both XPCs and `Autoupdate`), every helper carries
  `flags=0x10000(runtime)` plus a secure timestamp, and `codesign --verify --deep --strict` prints
  `valid on disk`. The Sparkle ZIP payload is 8,507,080 bytes and keeps `Versions/Current`.
  `scripts/publish-appcast.sh` (disposable key file, `WID_SPARKLE_KEY_FILE`) wrote a signed feed for
  `sparkle:version 2`, `1.1`, `minimumSystemVersion 14.0`, no `hardwareRequirements`, with
  `sign_update --verify` exit 0 and a one-byte-tampered copy exit 1. An arm64-only build is refused by
  the feed check, which is the negative control for the universal requirement.
- `python3 scripts/test-release-config.py`: exit 0. It now also proves the release is blocked by a
  placeholder `SUPublicEDKey`, an unsafe appcast URL, a non-integer build number, and a build number
  that is not greater than `dist/updates/last-build.txt`.
- Site: `cd writeitdown && npm ci && npx playwright test` - 460 passed, 36 skipped. Root landing
  `npm test` - 2 passed. The download page gained one `#release-notes` line inside the download card,
  so the Install/Activate/Refunds structure the journey asserts is unchanged.
- Pending, not claimed: notarization of a build carrying the re-signed Sparkle helpers (needs the
  Developer ID identity and notary credentials), the universal `swift build` through
  `scripts/package-app.sh` (needs Xcode), Gatekeeper verdicts on the new bundle, and every real-window
  Sparkle behaviour - no consent prompt on launch, no check before the toggle, the update UI refused or
  deferred whenever the Session room is shown (empty, writing, warning, failure and kept) and returned
  after leaving it, and the alert's buttons. Those belong to the release-Mac acceptance in
  `docs/RELEASE_CHECKLIST.md`. No DMG build, upload, deployment or merge was performed.

## 2026-10-23: Configured purchase build, no real-window acceptance

- `swift build && swift test`: exit 0, 198 tests in 16 suites. Existing signed Ed25519 fixtures exercise activation, product/device binding, expiry, persistence and revocation through the unchanged token verifier and HTTP client. The exhausted-trial Buy test now clicks the enabled control through an injected URL opener and verifies the public purchase page; it never opens a real checkout.
- `scripts/release-dmg.sh`: exit 0. The app and DMG are Developer ID signed, notarized, stapled and accepted by `spctl`. A read-only mount confirms the service URL, product ID, deployed public key, purchase URL and $4.99 price inside the image. DMG SHA-256: `714822ee9a5a80807c6ca42461fc12100e04892bf7a821c59c7bb011534f819a`.
- `python3 scripts/test-release-config.py`: exit 0; executes the packager in a sandbox, proving empty/incomplete/unsafe release configuration is refused before building or signing.
- This delivery is the integration. Installed-DMG TEST acceptance is pending and assigned to the maintainer, who deploys from another machine and then runs the real TEST card journey on the live site with a real installed DMG before LIVE. No GUI capture, screen-recording permission change, Finder installation, real payment or deployment was attempted here. Maintainer acceptance includes the returned key, clean-login Finder install/first launch, three-session exhaustion, real-window activation, second/third-Mac limits and refund revocation. Local signed-token tests do not establish that purchase loop. Keep LIVE disabled until it passes. TEST and LIVE must keep the same signing key and signed-token product ID so no new DMG is needed.

## 2026-10-22: Last-trial abandon, idle editor clear, and full-tree wipe wait

This revalidates the three-session native trial after review closed the last-trial activation gate. Exhausted or revoked restart now abandons the charged session before Upgrade, so Settings and writing menus stay locked. The room editor clears on idle or denied prepare, so a late keystroke cannot keep the wiped draft. Wipe waits in `scripts/qa-window.sh` poll the full AX tree; a no-match driver query had returned an empty tree and stalled the last-trial snapshot even though the room had already deleted the draft. The site, checkout configuration, and signed-license predicates are unchanged.

- `swift build && swift test`: passed, 198 tests in 16 suites (`swift test --list-tests`). Coverage includes last-trial nonempty restart to Upgrade with `phase == .idle`, idle/denied editor clear, and revocation blocking both a late keystroke and IME after wipe.
- `WID_QA_LICENSE_ONLY=1 WID_QA_THEME=light scripts/qa-window.sh <output>`: passed, 42 captured stages. The same command with `WID_QA_THEME=dark`: passed, 42 stages. Both package an ad-hoc app, use an isolated home and a disposable loopback signing fixture, and prove an empty room costs nothing, three real-input sessions spend the budget (Home 3/3, 2/3, then 1/3), the last wipe stays in-room with `DRAFT DELETED AT 0:08. ACTIVATE TO KEEP WRITING.`, the next keystroke and a restart open the existing activation screen with the full web-trial link, fixture activation opens the editor, offline validation retains access, and an explicit refund returns to activation without restoring the budget. They do not prove a genuine Waffo purchase. Evidence is local under `~/.no-mistakes/evidence/01M5HP1Q4R8NH7MXKFP8MQVY14/qa-license-light/` and `qa-license-dark/`.
- Inspected the light and dark screenshots for fresh Home, empty/unspent room, trial 1/2/3 Home and input, last wipe, exhausted activation, licensed Home, paid editor, offline Home/room, and refunded activation. Copy fits the existing AppKit layout; native focus remains visible on the duration `1` button and the order field. Checkout stays closed (`Checkout is not available yet.`). The scripted `a` can show a spelling or composition underline and `0 WORDS`; the session is still spent, matching first-input IME activity. Escape is not used to leave a room that may have active composition; the script clicks `ESC - EXIT`. This is not a Japanese IME acceptance result.
- `shellcheck scripts/qa-window.sh`, `bash -n scripts/qa-window.sh`, `go vet scripts/qa-license-fixture.go`, `plutil -lint Sources/FirstLine/Info.plist` and `git diff --check`: passed.
- Unverified release prerequisites remain: real Waffo test purchase, signed callback, buyer-visible credential activation and refund trace. Checkout URL, service URL, product ID and public key remain empty. No DMG build, upload, deployment or merge was performed. Full timing-sensitive real-window warn/recovery/wipe/kept-copy and Settings inspection were not run in this license-only pass; deterministic engine and AppKit view tests cover those paths but are not independent real-window acceptance.

Bounded follow-ups, not claimed fixed here:

- [ ] Reproduce and classify the prior RC report's 5/1077 per-key frame-match misses using an independent native capture run.
- [ ] Run real Japanese IME candidate selection, commit, cancellation, first-input trial charge, warning recovery and wipe/restart in a signed app. Direct `setMarkedText` tests and synthetic key delivery do not prove this.

## 2026-10-21: Mac-only three-session trial before signed activation

This supersedes the paid-only policy below. The site is unchanged. Only Mac trial behavior and the typing-origin/wipe-reset fix were ported from the free-trial branch; no release-mode switch, trial-ended controller, icon, DMG or website redesign was carried.

- Smallest safe design: `AppState` shares one trial-or-license gate across navigation, menus and first input. `SettingsStore` saves one of three usages before accepting the first nonempty committed text or IME activity, once per session. Empty rooms and blocked actions do not spend a session. Failed persistence rejects input with a visible error. Existing license records cannot fall back to a trial. `hasFullAccess`, the Waffo client, signed-token verification, activation rollback and refund handling are unchanged. The existing activation controller follows exhaustion; no second payment path was introduced.
- `swift build && swift test`: passed, 195 tests in 16 suites. Added real AppKit editor coverage for trial consumption, composition, exhaustion/restart, last-session danger recovery and completion, Settings round trips across the final wipe/completion, persistence failure, corrupt usage, activation and refund denial. Imported geometry tests first failed against the baseline's moving/centered writing origin, then passed with the fixed left origin and bottom-edge scrolling. The wipe clock and input hint now rearm in the same room.
- `WID_QA_LICENSE_ONLY=1 WID_QA_THEME=light scripts/qa-window.sh <output>`: passed, 28 captured stages. The same command with `WID_QA_THEME=dark`: passed, 28 stages. Both package an ad-hoc app, use an isolated home and a disposable loopback signing fixture, and prove an empty room costs nothing, three real-input sessions spend the budget, exhaustion survives restart, fixture activation opens the editor, offline validation retains access and an explicit refund blocks access without restoring the budget. They do not prove a genuine Waffo purchase. Evidence is local and ignored under `dist/mac-trial-pr/final-license-light/` and `dist/mac-trial-pr/final-license-dark/`.
- All captured light/dark screenshots were inspected. Trial counts, exhausted activation, licensed Home/editor, offline and refunded states fit the existing native layout; focus remains visible. On the first light run, Escape cancelled active composition rather than exiting, so the scripted trial uses the explicit EXIT button. This is not a Japanese IME acceptance result.
- `shellcheck scripts/qa-window.sh`, `bash -n scripts/qa-window.sh`, `go vet scripts/qa-license-fixture.go`, `plutil -lint Sources/FirstLine/Info.plist` and `git diff --check`: passed. Existing selector-construction warnings also occur in the untouched baseline; no new compiler error or test failure remains.
- User-visible changes are present: Home and Settings show trial sessions remaining, trial exhaustion opens the existing activation page with post-trial copy, paper width labels read Narrow/Wide paper, and the writing origin/wipe reset are corrected. This is not a no-UI-change merge candidate.
- Unverified release prerequisites: real Waffo test purchase, signed callback, buyer-visible credential activation and refund trace. Checkout URL, service URL, product ID and public key remain empty. No DMG build, upload, deployment or merge was performed. Full timing-sensitive real-window warn/recovery/wipe/kept-copy and Settings inspection were not run in this license-only pass; deterministic engine and AppKit view tests cover those paths but are not independent real-window acceptance.

Bounded follow-ups, not claimed fixed here:

- [ ] Reproduce and classify the prior RC report's 5/1077 per-key frame-match misses using an independent native capture run. This port does not remeasure or claim to eliminate those misses.
- [ ] Run real Japanese IME candidate selection, commit, cancellation, first-input trial charge, warning recovery and wipe/restart in a signed app. Direct `setMarkedText` tests and synthetic key delivery do not prove this.

## 2026-10-18 UTC: activation-first, paid-only reversal (historical)

This supersedes the native three-session trial in the earlier record below. Price remains USD $4.99 once; signature checks, two installations and seven-day offline grace are unchanged.

- `swift build && swift test`: passed, 183 tests in 15 suites. Trial-consumption tests were replaced by fresh-install, menu, direct-input/IME and persisted-legacy denial tests. Editor and session tests now use an explicit test-only licensed fixture; production still defaults to the real Waffo client.
- `WID_QA_LICENSE_ONLY=1 WID_QA_THEME=light scripts/qa-window.sh <output>` and the same command with `WID_QA_THEME=dark`: passed, 13 captured stages in light and 14 in dark, against isolated unactivated preferences and a disposable loopback signing service. The license-only flow checks the activation screen, full web-trial link, signed activation, real editor input, offline restart and direct return to activation after a refund. It also verifies the persisted file has no native trial counter. Evidence: ignored `tmp/waffo-mac/qa-paid-final-light/` and `qa-paid-final-dark/`.
- Initial window captures exposed an empty activation error triggered by focus changes. `activationFieldFocusChangesDoNotSubmitEmptyCredentials` reproduced it before the fix. The credential field now submits on the explicit action/Return, not on end-editing; the test passes.
- Light and dark activation, focus, activated and refunded states were inspected. Text fits the existing AppKit layout; there is no native trial or Home escape on the unactivated screen. The opaque credential tests verify raw UTF-8 transport/persistence and reject Unicode-equivalent aliases when deciding whether to reuse a cached activation.
- The full browser-trial target is checked through the actual link button's action with an injected external-URL opener. No browser checkout or real purchase was performed. The loopback order is synthetic and does not prove Waffo receipt/code interoperability.
- Full timing-sensitive window motion acceptance remains separate. The focused engine/room timing tests pass; no animation timing changes were made in this reversal.
- Real Waffo TEST checkout, signed callback, order/code-to-app activation, refund trace and verified production inputs remain uncompleted release prerequisites. No production DMG, public sale or deployment was performed.

## 2026-10-18: Waffo-backed Mac client, historical synthetic trial acceptance

- `swift build && swift test`: passed, 188 tests in 15 suites. The new real-client HTTP tests cover order-number requests, token signature/product/device/instance checks, signed renewal, legacy cache denial, first-input revocation, refunds and the exact seven-day expiry. Existing tests retain three-session consumption, IME, concurrency and activation rollback coverage.
- `WID_QA_LICENSE_ONLY=1 scripts/qa-window.sh <evidence-directory>`: passed with 14 captured stages. This packages a universal ad-hoc app, copies it into an isolated home, installs a fresh fixture public key only into that copy and uses a loopback service. Trial usage is deliberately seeded at three. The real window proved fourth-start denial, entered-order activation, real editor input without another trial charge, offline restart with access, then explicit refund rejection on restart. This is not a genuine Waffo order or payment test.
- Inspected the exhausted Upgrade, activated Upgrade, paid editor, offline Home and refunded Upgrade screenshots: text is not clipped, the order field and feedback remain aligned, native focus is visible. Local evidence lives under the ignored `tmp/waffo-mac/qa-license-head/` directory. The Settings layout was not independently inspected in a real window; automated view tests cover its changed copy and asynchronous feedback.
- Window QA exposed Home's stale `Checking license...` caption after asynchronous validation. Both active and revoked cases failed a focused view test before the Observation fix and pass afterward. A separate regression proved an opened empty room could accept input after revocation; first input now rechecks the existing trial/entitlement gate.
- Full motion-window QA did not pass: its Relaxed warn bounds used an obsolete percentage rather than the final three seconds, then screenshot/input latency let recovery arrive after the 12-second wipe. The bounds now match the fixed-three-second contract. Per the acceptance decision, license-window QA is separate from animation; deterministic `SilenceLimitTests` and `RoomTests` pass, but the full timing-sensitive window choreography remains pending independent acceptance.
- `go vet scripts/qa-license-fixture.go`, `shellcheck scripts/qa-window.sh scripts/release-dmg.sh`, `bash -n scripts/qa-window.sh scripts/release-dmg.sh`, `plutil -lint Sources/FirstLine/Info.plist` and `git diff --check` passed. Existing append-only selector-construction compiler warnings remain; they also occur in the untouched baseline.
- Not performed: genuine Waffo test purchase/callback/receipt verification, real-order activation/refund, production configuration, signing/notarization, public sale or deployment. These remain release blockers, not evidence supplied by mocks.


## First launch
- Delete `~/Library/Application Support/First Line/Config/settings.json`.
- Launch the app.
- Confirm Home appears directly, with no Intro or warm-up screen.
- Confirm Home says `The first draft only moves forward.`
- Confirm Home says `Stop for 8 seconds and the page clears.`
- Confirm the primary action says `Give it sixty seconds.`.
- Confirm the microcopy says `No delete. No paste. No undo.`

## Returning launch
- Relaunch the app.
- Confirm the app opens on the same Home screen.
- Confirm Home has NO duration selection (fixed 60s), shows the core 8-second rule, and the primary action says `Give it sixty seconds.`.

## Keyboard navigation
- Press `⌘1` and confirm the app returns to Writing mode.
- Press `⌘0` and confirm Home opens.
- Press `⌘,` and confirm Settings opens only when no writing session is active.

## English keyboard
- Start session from Home.
- Type plain English text.
- Confirm input stays in the editor.
- Confirm Backspace / Delete / Paste / Undo do not rewrite prior text.

## Session feel
- Confirm the session ground is bone canvas with fossils visible in the gutters.
- Confirm the writing surface is a white paper column (stroked/shadowed, ~720pt) centered on the bone ground.
- Confirm top chrome uses a subtle progress line plus small timer text.
- Confirm multiline text still weakens older lines (zen rendering).
- Confirm danger turns the fossil layer red (opacity unchanged, color-only transition).
- Under reduced motion, confirm no fossil animation plays.

## Chinese IME
- Switch to Chinese IME.
- Compose pinyin, open candidate list, confirm a candidate.
- Confirm composition does not prematurely trigger failure.
- Confirm committed Chinese text remains in the editor.

## Failure path
- Start a session.
- Type at least one line, then stop typing for 8 seconds.
- Confirm Failure screen appears.
- Confirm the narrator line reads `Draft deleted. it joined the pile.` in red.
- Confirm no new draft text or draft file appears under `~/Library/Application Support/First Line/`.
- Return to Home and confirm the durable red aftermath line persists until the next session starts.

## Success path
- Complete a session countdown.
- Confirm Success screen appears.
- Confirm the primary `Copy full text` button receives focus.
- Confirm clicking Copy shows a `Copied.` feedback.
- Confirm no new draft text or draft file appears under `~/Library/Application Support/First Line/` after success.

## Settings
- Change theme.
- Confirm the duration row is informational only: `60 seconds. Fixed.` (no control).
- Change reduced motion override.
- With an active license, confirm Trial & License shows only the status line and metadata (no key field, no Activate button, no buy link, no prefilled key).
- With an inactive license, confirm the trial status, explanation, empty key field, Activate, and Open Buy page.

## Manual QA Record

### 2026-09-24 - writeitdown batch 4, room parity

- `swift build` exit 0; `swift test` exit 0 (113 tests, 8 suites). All nine Batch 4 named filters and all twelve Batch 2 named filters separately exit 0. The inherited storage-symbol, brand/color and early-Finish negated `rg` gates exit 0; `bash -n scripts/qa-window.sh` exits 0. Command exit codes and logs: `/tmp/wid-b4-accept/results.txt` and adjacent logs (ephemeral build evidence).
- **Window QA pending independent Computer Use acceptance.** This background session cannot capture the macOS screen and did not grant screen permissions or run System Events/screencapture. `scripts/qa-window.sh 4` describes the light rest, typing, deny, warn, recovery, wipe, restart, real minute, copy, run again, and Escape flow. A separate graphical session must capture and inspect the stable states, observe deny feedback directly, check `pbpaste` against the exact draft, plus dark rest/warn/kept and reduced motion. The script does not capture the transient deny frame; physical IME candidate selection and exact 280 ms frames remain unverified.
- Live website was opened at `https://writeitdown.app/#trial` at 1440x900 with chrome-devtools-axi; its accessible room showed `1:00`, `0 WORDS`, and after idle `DRAFT WIPED - 0:52 UNUSED. TYPE TO RESTART.` The browser tool reported screenshots for rest/warn/wipe, but those paths were not available to this worker for inspection. The kept capture timed out. Fresh comparable web references and visual comparison remain pending independent acceptance; no visual pass is claimed here.

### 2026-09-24 - writeitdown batch 3, brand and tokens

- `swift build` exit 0; `swift test` exit 0 (105 Swift Testing tests, 7 suites). Five batch-3 named filters and all 12 batch-2 named filters individually exit 0. The inherited storage-reference `! rg`, early-Finish `! rg`, and batch-3 brand/color `! rg` each exit 0 with no matches. `bash -n scripts/qa-window.sh` exits 0.
- The package target and executable are `WriteItDown`; the source path remains `FirstLine`. `Info.plist` carries the bundle metadata for the future packaged app. Dynamic light/dark colors and the site-derived placeholder icon are covered by token tests and assets, not by an installed-app screenshot.
- **Window QA pending independent Computer Use acceptance**: this background session cannot capture the screen or use System Events. `scripts/qa-window.sh 3` now describes start and room in light appearance, Settings in light, then Settings, start, and room in dark; it was not run here. A fresh graphical session must inspect those states and record screenshots and pass/fail. Finder identity, packaged About identity, and actual icon rendering remain batch-7 checks.
- Physical IME and frame-level feedback are not verified here; neither interaction changes in batch 3.

### 2026-09-24 - writeitdown batch 2, engine parity

- `swift build` exit 0; `swift test` exit 0 (93 tests in 5 suites). All 12 named batch-2 filters individually exited 0. The inherited storage-reference and price-literal `! rg` gates exited 0. Window QA is **pending independent Computer Use acceptance**; this background session has no screen capture or System Events permission and did not run `scripts/qa-window.sh 2`.
- The scripted window flow now clicks the primary start button, waits three seconds to capture the unchanged clock, then captures typing, warning, in-room wipe, restart, kept, and the missing early Finish button. Independent acceptance must inspect each image and confirm the deletion time is elapsed time at the deadline, not remaining time or delayed sampling.
- Physical IME candidate selection and exact feedback frames remain not verified here.

### 2026-08-02

Debug build (`./.build/debug/FirstLine`)，light theme，真窗 1920x1054，ABC + Pinyin 输入源。截图存 `/tmp/flqa3/`。

- [x] Session: bone canvas ground、白纸 paper 列（720pt 居中、stroke + shadow）、zen 渲染可见（截图 03/20/21）。
- [x] Danger: fossil 层变红（纯颜色、opacity 不变）、veil 加强、倒计时 3 + `KEEP TYPING` 文案 + 红色 top hairline（截图 21）。
- [x] Deny 阻断: Cmd+z undo 与 Backspace 均被阻、文本不变（截图 22/23）。红色 narrator/shake/hairline 的状态驱动有单测覆盖（`EditorFocusTests`）；90ms/1.2s 视觉瞬时未用合成事件捕获（合成事件无权限点不到 90ms 窗口），留真机复核。
- [x] Failure: 8s 停笔 wipe + FailureView（`Draft deleted.`）+ wiped 文本进 fossil（截图 09/11）；返回 Home 后红色持久行 `Draft deleted. it joined the pile.` + fossil 保持（截图 10）。
- [x] Success: Cmd+Enter 完成 -> Success 卡（5 words + 预览 + 三动作 + Discard，主 Copy 聚焦蓝色 focus ring）；Copy full text 后 `pbpaste` 实测 = 原文（`deny check draft stays intact`）；markdown 已落盘 `~/Library/Application Support/First Line/Library/`（含 created_at/completed_at/duration/word_count 元数据）；`Copied.` 标签切换未直接观察（AX 按钮名为泛化 `button`，1.2s 窗口未捕获），留真机复核。
- [x] IME（拼音）: 真实组合 `上` 提交落字成功，marked text 渲染正常（截图 08）；组合期不误触发 failure。
- [x] 空 session: 60s 空文本到期 -> idle -> 自动回 Home（M-B2 修复实测）；截止瞬间迟到首输入正确裁决为 idle（无卡死 Session 面）。
- [ ] Reduced motion 视觉项: 未执行（留空）。
- [ ] Paste/Cut deny: 未执行（留空）。
- [ ] 980pt 最小宽度 fossil gutter 目测: 未执行（留空）。

#### Notes

- 合成 AX `click at` 无法聚焦编辑器（点 scroll area 后 `AXFocusedUIElement` 仍为 `AXWindow`）；`set focused of text area` 可正常聚焦。真机硬件点击需复核是否自动聚焦编辑器（AppKit NSTextView 在 ScrollView 内点击通常聚焦，但合成事件路径不等价）。
- session 开始时编辑器不自动聚焦（`AXFocusedUIElement=AXWindow`）。当前 UI 隐藏空草稿 Finish（wordCount > 0 门控），不影响功能；但作为「开场即写」体验，自动聚焦是后续候选改进（audit minor-deferred #3 已记录）。
- 长 keystroke 字符串在 System Events 下会丢空格（`keystroke "long string"`）；逐 key code 输入（key code 49 = space）正常。这是合成输入的已知限制，非产品缺陷。

### 2026-09-24 - writeitdown batch 1, storage removal

- Debug build: `swift build` exited 0; `swift test` exited 0 with 88 tests in 5 suites. All four named batch-1 filters exited 0, one test each. The expanded `! rg` storage-reference gate exited 0.
- Real-window QA: **not verified in this background session**. `scripts/qa-window.sh 1` built and launched the binary but System Events timed out (-1712) before the first capture. A direct `screencapture -x` returned `could not create image from display` (exit 1). No window screenshot was produced here. A fresh independent session subsequently accepted Batch 1 through authorized Computer Use in a graphical session; see the record below.
- Physical IME and exact deny feedback were not tested; neither changes in this batch.

### Independent acceptance - Batch 1 (2026-09-24, 118bc0e1db78ca04e6d59cb4a4510197a22c3420)

- PASS: `swift build` exit 0; `swift test` exit 0 (88 tests, 5 suites). Each of the four Batch 1 named filters exited 0 with one passing test. The negative `rg` check printed nothing (`rg` exit 1, negated exit 0).
- PASS: Computer Use real-window start (`shots/start.png`) and typed draft (`shots/typed.png`). The start page has no Library entry. An immediate Cmd+2 check within 455.496 ms kept the editor and text in place (`shots/command-two-immediate.png`). The earlier `shots/command-two.png` records an eight-second idle wipe during a slower call, not a shortcut failure.
- PASS: A fresh real-time 60-second run reached kept with only the Copy full text action (shown as `Copied.`) and Discard; no Copy for AI or Download .md (`shots/kept.png`). Discard then Cmd+, opened Settings, which has no Storage section and retains the trial/license controls (`shots/settings.png`, `Mac trial: 2 of 3 sessions used`).
- PASS: The isolated user home contained only `Config/settings.json`; no draft files or synthetic draft text were found after wipe and kept. The named kept/wiped tests also check that their isolated flows do not modify the real user root.
- NOT VERIFIED: Live license activation/revocation, physical IME, and a before/after runtime snapshot of the real user root. These are not Batch 1 window acceptance requirements.
- QA SCRIPT ISSUE: `scripts/qa-window.sh` assumes Return opens the room, but this version has no Return binding on Home. The authorized Computer Use acceptance used a click on the primary button instead. The script also uses System Events and screencapture, so it was not run in this Mini Computer Use session. Fix this acceptance harness separately; no Batch 1 product regression was observed.

Screenshot paths above are relative to `/Users/ichts/firstmate-homes/first-line/data/zd-wid-mac-b1-accept/` and the full independent report is `report.md` in that directory.

### 2026-08-05  -  Pure-AppKit rewrite

整个 app 从 SwiftUI 壳重写为纯 AppKit（SwiftUI 彻底退役，全仓 `grep import SwiftUI` = 0）；SessionEngine / AppendOnlyTextView / Infrastructure / Licensing / 全部 95 测试复用。Debug build，light theme，真窗。各态经守门狗启动（硬 12s auto-kill）+ 截图多模态目验，每态后查 CPU 无 loop。

- [x] **beep 根治（原核心痛点）**：进 session 后 `AXFocusedUIElement` 角色 = **AXTextArea**（不再是 AXWindow），打字落字、不再 NSBeep。修法：SessionViewController 在 viewDidAppear 稳健重试 makeFirstResponder（校验 firstResponder===textView 才停）+ didBecomeKey 兜底。
- [x] **卡死循环修复**：曾有一个 `_NSViewLayoutFeedbackLoop` 无限回环（FirstLineButton.updateLayer 在布局 pass 内设 contentTintColor）把机器 CPU 打到 98% 卡死；采样热栈定位后把 tint 移出 updateLayer，CPU 降到 <1%。教训：updateLayer() 绝不能设 content 属性。
- [x] **Session zen**：文字在白纸内、当前行锚 ~35%、前行淡、不溢出纸顶（单行 + 多行均验）。
- [x] **Fossils**：左右 gutter 宽短语（flipped NSView draw）；danger 时变红。
- [x] **Danger**：红 veil + 大倒计时 + `KEEP TYPING OR THE DRAFT IS DELETED` + 红 timer。
- [x] **Failure**：`Draft deleted.` + `You stopped for eight seconds. It joined the pile.` + Try Again / Back to Home + joined fossil。
- [x] **Success**：词数 + 草稿预览 + Copy full text / Copy for AI / Download .md / Discard；相位切换不再 0x0/残留（常驻容器 + 子 VC 切换）。
- [x] **Home**：fresh（标题/tagline/规则/License active/按钮）+ aftermath（红线 + margin fossil）。
- [x] **Settings**：Appearance/Session/Trial & License/Storage/About + Done。
- [x] **Upgrade**：trial 用尽 -> upsell + license 输入 + 激活 + 禁用 Buy + Back to Home。
- [x] **Library**：Cmd+2 -> 分栏列表（时间倒序）+ 详情 + Copy/Open/Reveal/Delete；持久化 session 可见。
- [x] `swift build` + `swift test` **95/8 全绿**贯穿每个重写阶段。

#### Notes

- 合成 keystroke 在应用获焦后可能被系统切回上次输入法（Pinyin）导致脏字；为干净自测在会话聚焦后强切 ABC（`TISSelectInputSource`）。这是自动化假象，非产品缺陷。
- SmokeFlowTests 里两个 wall-clock 重试测试（failedSaveRetries / concurrentFailingSaves）在机器重压下会 flake（已观察：并发启动多个 app 实例 + 编译时）；空闲重跑 0.05s 秒过。可改进：像 SessionEngine 那样注入时钟/scheduler 以去 wall-clock 依赖（既有小债，非本次引入）。
- 真机硬件点击、真 macOS IME 候选窗、reduced-motion 视觉项未用合成事件穷举，留真机复核。
- L3 头部的 “检查 CLAUDE.md” 旧约定已在 review round 1 清扫：23 个 Swift 头部统一改指 AGENTS.md（仓内仍无 CLAUDE.md）。

### 2026-08-05  -  Review round 1 (fix loop)

Reviewer 复审 pure-AppKit 重写后接受 1 个 BLOCKER + 4 个 FIX-NOW。Debug build，light theme，守门狗启动 + 截图多模态目验。修复提交：357a37f（BLOCKER + 描边）、280343d（Library + Settings + FirstLineMain 头部）。

- [x] **活动 session 草稿恢复（BLOCKER）**：Writing 中打字 -> Home -> 返回 Writing，草稿完整保留、与 engine 不分叉（截图 /tmp/restore-after-home.png）。修法：AppendOnlyTextView.loadRestoredText() 受控恢复入口（isRestoringProgrammatically + defer 复位），SessionViewController 仅在 engine 有稿且 editor 空时调用；用户 append-only 守卫语义不变（新测试验证恢复后 paste / cut / replaceCharacters 仍 deny）。
- [x] **描边 appearance-aware**：Session 白纸与 Finish 描边从一次性 cgColor 改为 FloodCanvasView updateLayer 重解析 + viewDidAppear 重设，浅 / 深主题切换正确。
- [x] **Library 布局**：正文顶对齐（FlippedDocumentView），不再沉底；操作栏 Copy Text + More 菜单（Open / Reveal / Delete），980pt 最小宽无裁切（截图 /tmp/lib-fix.png、/tmp/lib-more.png）。
- [x] **Settings license 状态**：active 仅显示 `License active.` + 元数据，无 key 输入框 / Activate / 明文（截图 /tmp/settings-active.png）；inactive 显示 trial 状态 + 说明 + 空 key 框 + Activate + Open Buy page（截图 /tmp/settings-inactive.png）。
- [x] **GEB 文档漂移**：apps/macos/AGENTS.md 改述纯 AppKit；FirstLineMain / SessionViewController 头部更新到当前职责；23 个 Swift 头部 CLAUDE.md 引用统一改指 AGENTS.md。
- [x] `swift build` + `swift test` 98/8 全绿（95 -> 98，新增恢复入口 + 守卫未削弱 + 空恢复 no-op 三测试）。

### Independent acceptance - Batch 2 (2026-09-24, 3f3fd31683b66a071b138028a8d9d1d8bc3c19b6)

- PASS: `swift build` exit 0; `swift test` exit 0 (93 tests, 5 suites). All 12 named Batch 2/deadline filters exited 0, each with one passing test. The inherited removed-symbol `! rg` and the additional early-Finish `! rg` both exited 0 with no matches. Logs: `logs/` alongside the independent report.
- PASS: On the Mini, Codex Computer Use targeted only the temporary FirstLine.app window. Clicking the start button entered the room; the clock stayed at `01:00` after three idle seconds (`shots/rest-entry.jpg`, `shots/rest-three-seconds.jpg`). First input started it (`shots/typed.jpg`, `00:58`). After 5.57 seconds idle the warning showed `3` (`shots/warn.jpg`); after 8.56 seconds the same room showed an empty editor and `DRAFT WIPED - 0:52 UNUSED. TYPE TO RESTART.` (`shots/wiped.jpg`). Typing restarted a fresh minute (`shots/restarted.jpg`).
- PASS: No Finish button was present. Cmd+Return did not complete an active session (`shots/command-return.jpg`). A full real-time minute with inputs less than five seconds apart reached kept with the complete 17-word draft and only `Copy full text` and `Discard` (`shots/kept.jpg`). The app was then quit via Computer Use.
- NOT VERIFIED: Physical IME candidate UI, a real 60-minute window, and signed Finder packaging. Their engine rules are covered by named tests where applicable. This is a temporary debug bundle, not a distribution build.
- HARNESS NOTE: `scripts/qa-window.sh 2` was not run because its System Events/screencapture capture route conflicts with the mandated authorized Mini Computer Use path. An equivalent real-window flow and screenshots were captured via Computer Use. The dark system appearance and legacy fossil treatment await the visual batches.

### Independent acceptance - Batch 2 (2026-09-24, 36943c795394dbfcf983ef03c21d87015d9ec7ae)

- PASS: `swift build` exit 0; `swift test` exit 0 (100 Swift Testing tests, 5 suites). All 12 Batch 2 named filters and seven additional targeted regression filters exited 0, one test each. The negative removed-symbol `rg` gate exited 0 with no matches. Evidence: `data/zd-wid-mac-b2-reaccept/logs/`.
- PASS: On the Mini, Codex Computer Use captured the FirstLine window only. The clock stayed at `01:00` after 3.054 seconds idle (`shots/rest-three-seconds.jpg`), started on first input (`shots/typed.jpg`), showed the warning at 5.579 seconds (`shots/warn.jpg`), and wiped in the same room at 8.569 seconds with `0:52 UNUSED` and 0 words (`shots/wiped.jpg`). Typing `new draft` restarted at 2 words (`shots/restarted.jpg`); Cmd+Return did not finish and no Finish button appeared (`shots/command-return.jpg`). A real 60-second run reached the kept screen with 21 words, Copy full text and Discard (`shots/kept.jpg`). An exhausted isolated trial reached Upgrade rather than bypassing the gate (`shots/mixed-restart.jpg`). Relative screenshot paths resolve under `data/zd-wid-mac-b2-reaccept/`.
- NOT VERIFIED: Physical Chinese IME marked-text warning/wipe, caret movement inside composition and blocking after commit. The available Computer Use typing submitted Latin text instead of creating candidates; the matching named filters passed. The live website counted `Hello 世界 こんにちは friend.` as 5 words (`shots/web-mixed.png`), but native Computer Use entered only `Hello friend.` (`shots/mixed-count.jpg`); same-sentence visual parity remains unverified. Engine Unicode word-count and reset filters passed.
- HARNESS NOTE: The original `scripts/qa-window.sh 2` uses System Events and screencapture and was not run because this acceptance required Mini Computer Use. An initial ephemeral Computer Use call was denied; a normal `gpt-5.6-sol` invocation completed the window QA. No background screenshot was used.

### Independent acceptance - Batch 3 (2026-09-24, 3b1694406b8ef0bedc30dc7a9cb467b2cbd4aff8)

- PASS: `swift build` exit 0; `swift test` exit 0 (106 tests, 7 suites). All five Batch 3 named filters passed separately (one test each). The negated legacy-brand/red `rg` check exited 0 with no matches. Logs are adjacent to this report.
- PASS: Real-window Computer Use captures in both appearances: light start `shots/01-light-start.jpg`, room `shots/08-light-room.jpg`, Settings `shots/03-light-settings.jpg`; dark start `shots/04-dark-start.jpg`, room `shots/05-dark-room.jpg`, Settings `shots/06-dark-settings.jpg`. The start screen has the WRITE_IT_DOWN mark, Newsreader headline, site deck, and `Give it sixty seconds.`; window and About display Write It Down. Settings explicitly reads Light or Dark in the respective captures. No visible old brand or legacy red in these states.
- PASS: Upgrade displays one-time `$4.99` (`shots/07-upgrade-4.99.jpg`). Light warning shows the site's alarm-colored numeral rather than the legacy red (`shots/09-light-warn.jpg`); exact light and dark token values are covered by named tests. Live website 1440x900 references: `shots/web-light.png` and `shots/web-dark.png`.
- NOT VERIFIED: Finder installation, packaged icon and bundle identity, notarization, physical IME, dark warning animation, and real checkout. These are not Batch 3 gates. Existing fossil/Abandon room details belong to Batch 4. `scripts/qa-window.sh 3` was not run because its System Events/screencapture route conflicts with the required Mini Computer Use route; equivalent six-state real-window QA was performed using Computer Use. System appearance was not changed. The temporary bundle and isolated homes were removed after the app quit.

### Independent acceptance - Batch 4 (2026-09-25, ad083cce78590a15e740a218953af59fcd29c6f8)

- FAIL (evidence incomplete): `swift build` exit 0; `swift test` exit 0 (114 tests / 8 suites); all nine `RoomTests/<named test>` filters exit 0, one test each. Batch 1 and Batch 3 negative rg gates and the Batch 4 removed-symbol gate exit 0 with no hits. See `build.log`, `test.log`, `filter-*.log`, `b1-gate.log`, `b3-gate.log`, `b4-gate.log` beside this record's acceptance report.
- PASS: Authorized Codex Computer Use targeted only `app.writeitdown.mac` launched through LaunchServices with isolated `CFFIXED_USER_HOME`. Rest, typing, Backspace alarm outline, warn at about 5.5 s, recovery, and in-room wipe were captured (`shots/light-rest.png`, `shots/typing.png`, `shots/light-deny.png`, `shots/light-warn.png`, `shots/recovery.png`, `shots/light-wipe.png`). Recovery was captured in dark, not light. The first dark deny screenshot did not capture the outline.
- PASS: A full real-time 60-second kept run reached 32 words (`shots/kept.png`); COPY TEXT changed to COPIED (`shots/copied.png`), and `pbpaste` exactly matched the 227-byte typed `draft.txt`. RUN IT AGAIN and Escape returned to the room and Home (`shots/run-again.png`, `shots/exit.png`). A separate Light 3180-character / 480-word run reached kept after 62.89 real seconds; `shots/light-kept.png` and `shots/light-kept-scroll.png` show chunk01 at the top and chunk30 at the bottom after scrolling.
- PASS: Dark rest, warn, and kept screenshots are `shots/rest.png`, `shots/warn.png`, `shots/kept.png`. Fresh live light web 1440x900 references are `shots/web-rest.png`, `shots/web-warn.png`, `shots/web-wipe.png`, `shots/web-kept.png`; comparable copy, layout and phase states were visually inspected.
- NOT VERIFIED: `shots/settings-reduced.png` shows Always Reduce and `shots/reduced-deny.png` shows no visible paper displacement against `shots/light-reduced-rest.png`, but the alarm outline was not captured in that deny frame, so the complete reduced-motion deny contract is not proven. No exact 200 ms cut frame, 280 ms movement trace, audible VoiceOver announcement, physical IME candidate interaction, or Light recovery screenshot. Do not count isolated snapshots as proof of transient motion.
- HARNESS DEVIATION: `scripts/qa-window.sh 4` was not run: it relies on System Events and `screencapture`, both prohibited for this Mini acceptance. Computer Use drove real app windows and captured evidence instead. No App crash was observed; trial gate after three isolated session starts is expected at this stage.
- MERGE AUTHORIZATION: Captain approved merging Batch 4 on these screenshots despite the NOT VERIFIED evidence above; those lines remain unresolved, not reclassified as pass.

### Trial writing-line position (2026-09-25)

- PENDING real-window Computer Use on the Mini: compare empty and four-line rooms against the web at 1440x900 and 390x844, in centered narrow and left wide alignment and fullscreen Focus Mode. No Mac window screenshot was captured in this background session. The AppKit viewport test covers both alignments; `swift build` and `swift test` pass (145 tests).

### Batch 5 implementation window QA (2026-09-25)

- PENDING independent Computer Use acceptance. This background session has no display access and did not run `scripts/qa-window.sh 5`, System Events, or `screencapture`; no real-window screenshot is claimed. A fresh graphical session must capture all three warning/recovery/wipe tiers, light/dark start and kept screens, keyboard-only and clipboard flow, duration persistence, fullscreen focus hover and keyboard/VoiceOver status access, alignment and three font sizes, and system appearance. Physical IME, transient frames, and audible VoiceOver remain NOT VERIFIED until separately observed.
- `scripts/qa-window.sh` only offers Batch 5; historical batches 1-4 are unavailable after the Home and room redesign. The Batch 5 flow begins by clicking the 1-minute duration button, captures all three silence tiers in isolated trial starts, and explicitly leaves longer real-time kept/visual settings checks for independent Computer Use.
- Deterministic implementation gate (2026-09-25, from `apps/macos/FirstLine/`): `swift build` exit 0; `swift test` exit 0 (137 tests / 12 suites). Each of the 22 Batch 5 named filters, 12 Batch 2 named/deadline filters, and four Batch 1 filters exited 0 individually; four Batch 1/2/3/4 `! rg` removed-symbol checks exited 0 with no hits. Logs under `/tmp/wid-b5-accept/` on the build host. A timed guarded-input test appended 15,750 characters through `AppendOnlyTextView` (1.764 s for 150 chunks on this host); this is not a substitute for window typing QA.

### Independent acceptance - Batch 5 (2026-09-25, 8baa24f725bf55c043cc3570ee8fa7552a6284cd)

- FAIL overall: `swift build` and `swift test` exited 0 (143 tests, 12 suites); all 22 Batch 5 named filters exited 0 with one passing test each. The supplemental removed-symbol negative rg check exited 0 with no matches.
- PASS: App-targeted Codex Computer Use on a temporary SwiftPM debug bundle showed a clean start with five direct-start buttons and Standard silence by default (`shots/start.png`). The 5-minute choice survived an app relaunch (`shots/room-five-rest.png`, `shots/relaunch-five.png`). The clock held at 5:00 before typing.
- PASS: Actual Strict, Standard, and Relaxed warning/recovery/wipe runs captured at approximately 2/5, 5/8, and 9/12 seconds respectively (`shots/strict-warn.png`, `shots/strict-recovery.png`, `shots/strict-wipe.png`, `shots/standard-warn.png`, `shots/standard-recovery.png`, `shots/standard-wipe.png`, `shots/relaxed-warn.png`, `shots/relaxed-recovery.png`, `shots/relaxed-wipe.png`).
- PASS: Settings contained System appearance, Focus Mode, alignment, and three font sizes, but no duration or silence controls (`shots/settings-default.png`, `shots/settings-in-room.png`, `shots/settings-small.png`, `shots/settings-large.png`). Light and dark start states were inspected (`shots/start-light.png`, `shots/start-dark.png`). Fullscreen Focus Mode hid the clock and count until pointer hover (`shots/focus-hidden.png`, `shots/focus-clock-hover.png`, `shots/focus-count-hover.png`).
- PASS: A real uninterrupted 60.934-second run reached `0:00 - 31 WORDS KEPT.` without a promotional heading (`shots/kept-real.png`). Cmd+C changed to COPIED and the clipboard exactly matched the 155-character kept draft (`shots/kept-copied-real.png`). Cmd+W closed the app window.
- FAIL: After that kept session, Cmd+N showed 1:00 and 0 WORDS but left the previous full draft visibly in the new editor and its accessibility value (`shots/cmd-new-real.png`, independently recaptured as `shots/cmd-new-confirm.png`). Fix before merge and add a view-level regression for kept-to-new and active-to-new transitions.
- NOT VERIFIED: Physical IME, actual VoiceOver announcement and keyboard retrieval of hidden Focus Mode chrome, changing visual settings with a live nonempty timed draft, and large-draft typing performance. The legacy `scripts/qa-window.sh 5` was not run because it drives System Events and screencapture, prohibited for this Mini acceptance; the application-window-only Computer Use path was used instead.

### Independent acceptance - Batch 5 recheck (2026-09-25, 86329d3de4b9857e0b818662538ebd62dd650b11)

- PASS: `swift build` and `swift test` exited 0 (144 tests, 12 suites); each of the 22 Batch 5 named filters exited 0 with one passing test. The shared removed-symbol negative rg check exited 0 with no matches.
- PASS: App-targeted Sol Computer Use on a temporary SwiftPM debug bundle showed the five direct-start lengths and Standard 8s default (`shots/01-fresh-start-standard-8s.png`). A real one-minute run reached kept (`shots/02-kept-after-full-minute.png`); Cmd+C clipboard text exactly matched the editor accessibility value.
- PASS: Cmd+N from kept cleared both visible editor and accessibility value, displaying 1:00 / 0 WORDS (`shots/03-cmd-n-from-kept-blank.png`). Cmd+N during active writing did the same (`shots/04-cmd-n-while-active-blank.png`). The next new input contained only the new phrase (`shots/05-fresh-phrase-only.png`). This independently resolves the visible stale-draft failure seen on 8baa24f.
- PASS: On a fresh isolated home, Standard warning at 5252 ms (`shots/11-standard-warn-clean.png`) and wipe at 8401 ms (`shots/12-standard-wipe-clean.png`) were followed by typing in the same room: the editor AX value was exactly `restart phoenix new`, and the window showed 1:00 / 3 WORDS with no old text (`shots/13-standard-restart-clean.png`). Cmd+W closed the app. Two earlier attempts exhausted their separate trial homes through automation timing misses; these were test setup errors, not product failures.
- NOT RE-RUN: The prior Batch 5 independent report covers the other silence limits, settings, focus and light/dark screenshots. Physical IME, actual VoiceOver access and large-draft typing performance remain unverified. The legacy `scripts/qa-window.sh 5` was not executed because its System Events and screencapture path is disallowed for this Mini Computer Use acceptance.

### Batch 6 window QA (2026-09-25)

- PENDING independent Computer Use acceptance. This background build session has no screen access; `scripts/qa-window.sh 6` now encodes three first-input trials and the fourth-start Upgrade route, but was not run here. No screen permission was granted and no `screencapture` or System Events operation was attempted.
- NOT VERIFIED in a window: configured checkout opening in the default browser; Settings displaying `License active.` after activation. `WIDCheckoutURL` is empty pending the owner-created Dodo product, and no Dodo test-mode key was supplied. These steps must be recorded separately by the independent acceptance session; no live API call was made.
- Deterministic batch 6 build-session gate (2026-09-25, before implementation commit): from `apps/macos/FirstLine/`, `swift build` exit 0; `swift test` exit 0 (152 tests / 13 suites). Each `swift test --filter <Suite>/<function>` exited 0 for Batch 6: `LicenseFlowTests/{trialIsConsumedOnFirstKeystrokeNotOnEntry,untouchedRoomDoesNotConsumeTrial,exhaustedTrialRoutesToUpgrade,checkoutURLComesFromInfoPlist,displayPriceComesFromInfoPlist}` and `DodoLicenseClientTests/{activateBuildsPublicRequestWithoutAuthHeader,errorCodesMapToLicenseActivationError}`. Each Batch 2 named filter exited 0: `SessionEngineTests/{clockStartsOnFirstInputNotOnStart,markedTextStartsTheClock,whitespaceOnlyDraftAtDeadlineWipes,wipeReportsUnusedSeconds,keystrokeAfterWipeStartsFreshSessionWithSameDuration,wordCountMatchesWebCases,fiveAndEightSecondRulesHoldForSixtyMinuteSession,exactDeadlineTieResolvesToFailure,bothDeadlinesPassedWithSilenceEarlierResolvesToFailure,lateActivityAfterWipeDeadlineIsRejectedAndPhaseIsFailure}`, `SettingsStoreTests/invalidStoredDurationFallsBackToSixtySeconds`, `EditorFocusTests/movementCommandsDenyAndKeepCaretAtEnd`. The Batch 1 removed-symbol, Batch 3 old-brand, and Batch 6 Swift-price `! rg` gates all exited 0 with zero matches. Dodo client tests injected a stub URLProtocol; no real API request was made.

### Batch 7 pre-release package QA (2026-09-28)

- PASS deterministic: `swift build` exit 0; `swift test` exit 0 (177 tests / 13 suites); `scripts/package-app.sh --adhoc` exit 0 and `codesign --verify --deep --strict` passed. `cd writeitdown && npm test` exit 0 (52 passed, 4 skipped). Logs under `/var/tmp/2026-09-28-zd-wid-mac-b7/`.
- PENDING Developer ID release: `scripts/release-dmg.sh` exits 1 with a clear missing-identity error. The Apple certificates API returned a 403 Account Holder-only error. No signed, notarized DMG, staple validation, Gatekeeper check or SHA-256 release artifact is claimed yet. Dodo live verification failed: submitted `https://firstline.page` times out from this Mini (`curl -sI` HTTP 000, 15 seconds); the submitted social URL `https://x.com/iansublates` returned HTTP 200. Live checkout/product ID remain empty.
- PASS Dodo test mode: created the one-time USD $4.99 product `pdt_0NobQfCR3EMaJJnJ4v36M` with a non-expiring license entitlement limited to two activations, and a manually issued sandbox key held only at `~/.config/writeitdown/dodo.env` (0600). `WID_DODO_E2E=1 swift test --filter LiveDodoAcceptanceTests` exit 0: the real AppState + DodoLicenseClient activated the key and a mismatched configured product ID was refused. Log: `/var/tmp/2026-09-28-zd-wid-mac-b7/live-dodo-test.log` (no key printed). Test mode is not proof of a live checkout or customer delivery email.
- PENDING packaged-app window QA: launched the ad-hoc `.app` with a fresh `CFFIXED_USER_HOME`, but two app-targeted Codex Computer Use attempts were refused with `Computer Use was not approved to use Write It Down`. No screenshot or observation of Finder name, About identifier, icon, fonts, room, Upgrade, or Settings is claimed. Retry once approval is granted on the final Developer ID signed app; do not treat a successful `open` command as visual acceptance.

### Polar provider change and signing retry (2026-09-29)

- PASS deterministic: `swift build` exit 0; `swift test` exit 0 (177 tests / 14 suites), including stubbed public Polar activation, benefit scoping, third-device/refunded denial, and offline error behavior. `cd writeitdown && npm test` exit 0 (52 passed, 4 skipped). Logs under `/var/tmp/2026-09-29-zd-wid-mac-b7/`.
- PENDING Polar sandbox: the separately isolated `https://sandbox.polar.sh/` opens a login page; owner sign-in and a sandbox organization, benefit, and license key are still needed. `LivePolarAcceptanceTests` is disabled by default and has not made a network request. No real Polar key activation is claimed.
- PENDING signing: the Account Holder-installed Developer ID Application identity is visible in `security find-identity`, but `scripts/release-dmg.sh --staging` timed out after 180 seconds at `codesign ... --options runtime --timestamp` immediately after `replacing existing signature`. No DMG, notarization, staple, Gatekeeper verdict or release checksum exists. An interactive keychain authorization prompt or private-key access policy must be resolved in the GUI; do not claim signing acceptance from the ad-hoc package.

### Signing record correction (2026-10-05)

- CORRECTION (resolves the stale PENDING line above): later on 2026-09-29 the same `scripts/release-dmg.sh --staging` was re-run to completion on the Mini; log `/var/tmp/2026-09-29-zd-wid-mac-b7/release-dmg.log`. The hardened-runtime Developer ID signature applied and verified (`valid on disk`, `satisfies its Designated Requirement`), `Write-It-Down-1.0-staging.dmg` was created, notary submission `e8ea2814-f490-4bc3-91a8-d741a9e8c40b` was reported `Accepted`, `stapler staple` and `stapler validate` both succeeded, `spctl -a -t open` returned `accepted (source=Notarized Developer ID)`, and the `.sha256` sidecar was written. That DMG and the disposable worktree that produced it are no longer on disk, so nothing from that run survives as an artifact; it proves the staging pipeline works end to end, not that a distributable DMG exists.
- PASS real-window QA via the rewritten `scripts/qa-window.sh` (2026-10-05, cua-driver daemon route, no Computer Use): the ad-hoc universal app under a fresh `CFFIXED_USER_HOME` passed home budget text, five duration buttons, Standard 8s room entry, typed `hello world` (2 WORDS), blocked Backspace, warn wash with the numeral in AX, single-key recovery, literal `DRAFT WIPED - UNUSED. TYPE TO RESTART.` report, fresh restart input, Escape to Home, and `trialSessionsUsed` billing truth (2 first-inputs). Screenshots and AX snapshots: `/var/tmp/2026-10-05-zd-wid-mac-buildtools/qa-window-run2/`. The 280 ms deny hairline and 120 ms recovery snap single frames remain NOT VERIFIED at CLI latency, consistent with the tooling limits recorded above.

### After design-system restyle and in-app checkout (2026-10-23)

Scope: every native surface moved to the approved After screens with the 2026-10-22 background A tokens (page `#F7F7F5`, sheet `#FFFFFF`, sheet-shadow, system sans UI, Newsreader writing, red pen, dark `#15140F`/`#26231C`). The picker now selects duration/silence before Begin enters the room. Both paper widths retain a fixed left writing origin, and warning/kept retain mouse exit and Escape. The requested pasted-key trim includes its tests and web copy behaviour; the in-app Buy contract is owned by `LICENSE_PAYMENT_SPEC.md#in-app-checkout`. No test purchase or charge was made.

- PASS deterministic: from `apps/macos/FirstLine/`, `swift build` exit 0 and `swift test` exit 0 (208 tests / 18 suites). Logs: `/Users/ichts/Desktop/Write It Down - Mac App Design Acceptance/logs/swift-build.log` and `swift-test.log`. The suite includes `DesignTokenTests` (background A + dark roles + system-sans/Newsreader typography), `CheckoutClientTests` (local URLProtocol fixture: POST/no-body, rejection of a returned 302 status, Stripe destination validation, success opens hosted URL, every error falls back to mac.html), the cae7eae trim cases, and `SnapshotTests`.
- CORRECTION to the checkout proof above: that run's fixture returned 302 through `didReceive` without a redirect notification, so it did not prove refusal to follow redirects. The revised fixture sends URLProtocol redirect notifications for 301/302/303/307/308. A default-session control checks that the target is requested, and the checkout-client test checks that it is not. This is local client coverage only; Air, real TEST purchase and installed-DMG acceptance remain pending.
- PASS native snapshots: `WID_SNAPSHOT_DIR='/Users/ichts/Desktop/Write It Down - Mac App Design Acceptance/snapshots' swift test --filter SnapshotTests` exit 0, 33 PNGs, 1040x720. The test instantiates the actual AppKit surfaces, samples rendered page/sheet pixels against the tokens (old beige/cream would fail), and covers picker/activation (inactive, active, checking, activating, unavailable, error), settings (active and license entry), room (rest, typing, warning normal/reduced, deleted, kept, copied), focus states, light and dark. Log: `logs/snapshot-test.log`.
- PASS reference and pairing: live `https://writeitdown.app/` landing and `#trial` at Chromium 1040x720 in light/dark were captured with Playwright (`references/`, script `capture-live.mjs`); approved After crops were rendered from the design-system `app.html` (`design/`). Paired app/reference images are in `pairs/`; the contact sheet is `app-contact-sheet.png`. The live references confirm the same page/sheet/type/red tokens; the app keeps its real narrow/wide paper, medium writing size and native chrome.
- NOT VERIFIED in snapshots: the native titlebar/traffic lights and focus rings are system/window overlays, not part of an NSView `cacheDisplay` content render. The focus state screenshots show layout only, not the ring. Real-window Gatekeeper first launch, installed-DMG purchase/activation, actual focus-ring pixels, VoiceOver and physical IME remain pending independent Air acceptance; do not treat these content snapshots as live-window captures. Requested Air captures: 1040x720 window light/dark with the native titlebar, Begin focused, activation field focused, Settings popup focused, kept Copy text focused, and the installed DMG first launch.
- PASS web delivery checks: `cd writeitdown && npm ci` exit 0; `npx playwright test` exit 0 (387 passed, 29 skipped) after the hash update; `npm run release-check -- --download` and `npm run release-check` both exit 0 (static; not live); the page hash cross-checks the artifact. Logs: `logs/writeitdown-playwright.log`, `logs/release-check-download.log`, `logs/release-check-all.log`.
- PASS signed artifact: `scripts/release-dmg.sh` exit 0 (log `logs/release-dmg.log`). Developer ID hardened-runtime app and DMG signed; notary submissions accepted; app and DMG stapled; `hdiutil`/`spctl -a -t open --context context:primary-signature` accepted; `codesign --verify --deep --strict` and `spctl -a -t exec` accepted; universal x86_64+arm64. Artifact: `dist/Write-It-Down-1.0.dmg`, SHA-256 `9b15a4193b1fc421458ef9e0f1748eef1099377570adc31d8886741373ed29c1`; copied with its sidecar to `dmg/`. `writeitdown/download/index.html` and the `journey:live` expectation publish that exact hash. This artifact is a pre-validation review candidate, not a final release, and its bytes must remain unchanged for Air comparison. Later source/package-input changes require the outer release pipeline to rebuild, sign and notarize once after the final head and correct the download hash. This record does not establish final-head artifact acceptance. No deployment or live payment was performed.
- Negative controls: restoring the old `#D8D2C3` page or `#F7F4EA` sheet fails `DesignTokenTests` and the snapshot page/sheet pixel assertions; restoring IBM Plex Mono UI labels fails `DesignTokenTests/uiIsSystemSansAndWritingIsNewsreader`; the old untrimmed key path fails the cae7eae whitespace/no-request/internal-byte tests; the old Buy path (open mac.html directly) fails `CheckoutClientTests/appStateOpensHostedCheckoutAndUsesFallbackOnlyOnError`. The screenshots are not used as a substitute for these assertions.

### Live-room consistency replacement (2026-10-23, clean replacement branch)

Scope: the clean replacement of the obsolete design-system PR. It carries the approved After surfaces, background A tokens, in-app hosted checkout and pasted-key trim as one squashed change, then aligns the room with the live writeitdown.app trial: centered zen writing, the live gradient previous-line fade, the live strings, the kept sheet, and no top-left pill, progress bar or silence meter. The captain's two-step Esc/click exit is the one deliberate native override of the live immediate exit. Current code, `docs/WRITEITDOWN_PLAN.md` section 6 and the private acceptance table are the authority; the earlier entries in this file describe superseded candidates, including the fixed-left origin and immediate-exit behavior. No payment, deployment or download-hash update was performed.

- PASS deterministic: from `apps/macos/FirstLine/`, `swift build` exit 0 (log `logs/swift-build.log`) and `swift test` exit 0, 218 tests in 18 suites (log `logs/swift-test.log`). Coverage includes centered current-line placement at 39% of the sheet, the mask stops (0.22 one rendered line up, 0.07 two up), uniform ink text, all-phase absence of the pill, the live warning/deletion/kept strings, the restored post-wipe `Start typing.` hint, the kept heading/receipt/actions and count, kept focus on COPY TEXT, exit confirmation (first request arms, second within 2 s leaves, expiry after the window, typing cancellation, click parity), plus the retained append-only/IME/session/license tests.
- PASS native snapshots: `WID_SNAPSHOT_DIR='<private acceptance dir>/snapshots' swift test --filter SnapshotTests` exit 0, 36 PNGs at 1040x720 (log `logs/snapshot-test.log`). States cover picker, activation (inactive/active/checking/activating/unavailable/error), settings, room rest/typing/warning normal and reduced/deleted/kept/copied/exit-hint, focus and both appearances; the test samples page/sheet pixels against the tokens. Window capture is blocked on the Mini, so these are content snapshots, not live-window evidence.
- PASS live parity: Playwright at 1040x720 captured the live trial rest/typing/warning/deleted/kept/copied states in light and dark; computed styles, text and rects are in `references/live-measurements.json`, and the paired images are in `pairs/` (`room-states.png`/`.pdf` and per-state pairs). Measured parity: 28/44.8 Newsreader, centered, 39% sheet anchor, mask alphas (live darkest 229/100 vs Mac 229/102 for the top/middle previous lines), 13 pt machine strings with the same tracking, 129.6/130 numeral, 586 pt kept measure, 48 pt Newsreader 500 kept heading, 0:52 unused-time deletion sentence and the same kept copy. Deliberate differences and their reasons are in the private consistency table.
- PASS web delivery checks for the imported copy behavior: `cd writeitdown && npm ci` exit 0 and `npx playwright test` exit 0, 395 passed and 29 expected skips (log `logs/writeitdown-playwright.log`). The repository-root `npm ci && npm test` also exits 0 with 2 passed (log `logs/root-playwright.log`); the root landing was not changed.
- UPDATED, NOT RUN on the Mini: `scripts/qa-window.sh` and `scripts/dmg-journey.sh` now assert the live strings, the restored post-wipe hint and the two-step exit; `bash -n` passes. Live-window execution is blocked on the Mini for this task, so the Air hand test and the release follow-up own that evidence. Physical IME candidate windows, AppKit focus-ring pixels, VoiceOver and the installed-DMG/Gatekeeper flow remain not verified by content snapshots.
- NEGATIVE CONTROLS relied on: the mask test fails if the fade stops move off the rendered line centres; the pill test fails if any room phase renders `forward only`/`done`; the exit tests fail if one Escape leaves or the hint does not expire; the string tests fail on any restatement of the old sentence case, `Keep typing`, `Esc to leave`, `Not saved` or left-aligned kept layout; the token tests fail on the old beige/cream palette.
#### Review correction evidence

The preceding captures and candidate predate the review corrections. They remain static visual references, not proof of persistent COPIED state, exact credential bytes, fresh AX tokens or wash recovery timing. The private paired-shot table and DMG must be refreshed in the outer acceptance/release phases; this worktree-only review does not write to Desktop or run those phases.

- Kept/copy: `RoomTests.copyButtonSwitchesToCopied` now exercises copy followed by tick, hover, mouse exit, font-size refresh and a new session. COPIED must survive every refresh and reset only for the new session.
- Activation/delivery: `LicenseFlowTests` covers the native request, persisted key, cached-key validation and upgrade precheck. `buy.test.mjs` executes delivery/copy with DOM/HTTP/clipboard fixtures; `qa/checkout.spec.mjs` adds browser cases. Only ASCII SPACE/TAB/CR/LF at the edges are discarded; NBSP, Unicode spaces and internal bytes remain unchanged. ASCII-padding-only input makes no native request and exposes no web key.
- Warning recovery/cut: `RoomTests` covers a runtime 120 ms linear opacity animation to zero through input recovery and cut cleanup, immediate warn/cut updates and reduced-motion cancellation. The same shared wash boundary owns both exit paths. Temporal parity still needs fresh rendered-frame evidence, not just the earlier paired stills.
- Window exit: `exit_room_by_click` polls the current room before the first click; `assert_exit_hint` polls again before the confirmation click. Real cua-driver execution remains pending on Air.
- Focused verification: `cd apps/macos/FirstLine && swift test --filter 'RoomTests|LicenseFlowTests'` passed, 64 tests in 2 suites; `node --test writeitdown/buy.test.mjs` passed, 11 tests; `bash -n apps/macos/FirstLine/scripts/qa-window.sh` passed. The initial Node run exposed a fixture error (treating the history URL string as an object); after correcting the fixture, the same test against HEAD's unmodified `buy.js` failed on five Unicode/control-space cases and the corrected script passed all 11. Logs are local under `apps/macos/FirstLine/.build/review-evidence/`. The Swift build emitted existing explicit-Selector warnings in `AppendOnlyInputPolicy.swift`; these are outside the corrected area. Full suites, Playwright browser cases, paired screenshots, live windows, installed DMG and physical IME were not run by this phase.

#### Air P0 targeted regression correction

- Reproduced before fixing: the new `RoomTests.inputClientCompositionNeverDenies` sequence called real `setMarkedText`, then two `deleteBackward` calls. AppKit ended marking after the first delete, leaving `private draftn`; the second delete set `lastDenyAt`. Deletion now replaces only the marked candidate via `setMarkedText`, keeping the remaining candidate marked and preserving committed text. Coverage includes commit, replacement/unmark, cancellation/unmark, backward/forward/selected deletion with Pinyin, Japanese, Korean and a ZWJ emoji. Every sequence asserts no deny, matching editor/engine text, then a real deny and unchanged draft for committed deletion.
- Reproduced before fixing: COPY TEXT retained the default focus ring, had no hover transform/animation, and the long-kept scroll view exposed a vertical scroller. The room primary now uses a 2 px ink outline with a 3 px gap, hover -1 px, press 0.97 scale and 160 ms cubic-bezier(.22,1,.36,1) feedback, without transitions under reduced motion. Other native buttons retain their existing behavior. Long-kept content scrolls without a scroller. Existing COPIED persistence was already correct; its regression now also verifies shrinking width around the fixed centre.
- PASS focused command from `apps/macos/FirstLine/`: `WID_SNAPSHOT_DIR='<gate evidence>/p0-regression' swift test --filter 'RoomTests/(inputClientCompositionNeverDenies|keptCopyMatchesLiveHoverAndPressMotion|keptStateFocusesCopyText|longKeptDraftStaysReadableInsideItsOwnScroller|copyButtonSwitchesToCopied)|EditorFocusTests/(imeCompositionAndCommitAppendsCommittedText|insertTextAppendsEmojiWithoutFalseDeny|directReplaceCharactersOutsideInsertTextDeniesAndBlocks)|SnapshotTests/keptCopyFocusRendersInLightAndDark'`, exit 0, 9 tests in 3 suites (24 composition cases and both focus appearances). No full suite, linter or static analysis was run. Compilation emitted the existing explicit-Selector warnings, not new test failures.
- Evidence: four 1040x720 AppKit content PNGs in the gate evidence `p0-regression/` directory, `room-{copy,copied}-focus-{light,dark}.png`. Focus pixels are asserted against the appearance's ink token. Inspected the light COPY TEXT and dark COPIED images: visible ink outlines, no blue ring, no persistent scroller. An initial capture exposed clipping of the custom outline; disabling clipping at the room button layer fixed it, and the rendered-pixel assertion guards that regression.
- Still pending, not a pass: same-size live-web/window pairs, temporal video frames, physical English/Pinyin input, clipboard/double-exit/trial-exhaustion journey, QA activation and this-device deactivation, and opening LIVE checkout without payment. This phase runs on the Mini, where native GUI journeys are prohibited; the worktree boundary also forbids installing into `/Applications`. No recorder/AX permission denial was observed or inferred because no window journey was attempted. The signed candidate below predates these fixes and must not be presented as containing them; rebuilding/signing/installing belongs to the authorized outer acceptance/release follow-up. The private consistency table and Desktop evidence remain untouched by this worktree-only phase.

- CANDIDATE: `scripts/release-dmg.sh` exit 0 from source commit `c133b9c` (log `logs/release-dmg.log`). The app and DMG were Developer ID signed with the hardened runtime, notarized (submission `4871c86d-f4c8-4251-a572-57b7fccc3ef4` for the app, `16f70d72-22dc-4785-97cf-b5e65fc369bf` for the DMG, both Accepted), stapled and validated; `spctl -a -t open` and `spctl -a -t exec` accepted, and the app binary is universal x86_64+arm64. Artifact: `dist/Write-It-Down-1.0.dmg`, SHA-256 `7ec19d3dc2b8913b65457c860cf707c25e72d918ff0be9cd337cce69e03c1dcf`, copied with its sidecar to the private acceptance directory's `dmg/`. This was a hand-test candidate, not a final release; its checksum is superseded below. No deployment or live payment was performed.

#### Final release binding

- Source: `63536b3196394bb4c6907312c79c7eeb720dfd19`. `bash apps/macos/FirstLine/scripts/release-dmg.sh` exited 0: universal app and DMG signed, notarized, stapled and accepted by Gatekeeper. App submission `8971788e-2eb0-4a64-85f1-c28d55792efc`; DMG submission `3fa419c8-b51b-4c39-9edc-87d46c7ad4cd`.
- Preserved artifact: gate evidence `01M5N1JFFTPHD293AKSC2X1A5B/final-release/Write-It-Down-1.0.dmg`, with `.sha256` and `manifest.json`. SHA-256: `0c69512b4b144f4bc61bec88507a4c446a3b5e237083af8016b88f7067d8a7a6`. The manifest lists SHA-256 per app/packaging input and their normalized JSON identity `d64c66a0f2d641d1a82af88964bb0feed3ff22969b2c3a25594dab1adfc3dae6`.
- The artifact-to-page assertion initially exited 1 because the page still named the old artifact. After updating the download page and `journey:live` expected checksum, the artifact/page/journey digest comparison exited 0. `node writeitdown/release-check.mjs --download` and `python3 apps/macos/FirstLine/scripts/test-release-config.py` each exited 0. No complete suite, lint, deployment, payment or new GUI recording was run.
- Acceptance exception: main explicitly accepted segmented installed-app recordings plus the Air Buy hand test under "不用重新录了吧", as recorded in the gate decision. This is not an all-eight-live-pass claim and does not explain the unproven Mini Buy failure. Recording folders and replacement PR URL were not supplied to this phase. Existing evidence and the payment waiver remain unchanged.
- Later app or packaging changes invalidate this binding. The outer pipeline must refresh the artifact, manifest, download digest and journey expectation before reporting readiness. Documentation-only changes here are not packaging inputs.

## Sixth hands-on round (2026-10-24, branch `fm/wid-mac-consistency`, PR 58)

- Rebase: `git rebase origin/main` onto `2fcbf6f` (split-W logo PR 59) resolved the HomeController, Typography, BrandTests, AGENTS and docs conflicts; the A split-W lockup stays on the start screen and the rebased suite passed after setting the line-pitch test's window to `.aqua` (the previous run depended on the system appearance).
- Deterministic: full `swift test` 276 passed (RoomTests 32, BrandTests 6, ReviewRoundTests 11, RoundThreeTests 18, EditorFocusTests 33; the rest unchanged). Includes `firstPinyinKeyAfterAWipeThroughTheInputContext`, which selects the Apple Pinyin source through `TISSelectInputSource` and asserts the first key survives through `NSTextInputContext` when the host window is active; a headless host records case 53 as a known unverified issue instead. The real-window signed-DMG recordings remain pending: the Air is in use, the cua-driver daemon is not permitted, and the real Pinyin/VoiceOver pass belongs to the signed-build recording. No physical IME or VoiceOver session was run.
- Captures reviewed (sixth): `captures/sixth/kept-final.png` (`You wrote it down.` + `5 MINUTES. 63 WORDS.`; copy pill 141 pt; restart 48 pt outline), `failure-final.png` (`You stopped.`; `Begin again`; red receipt below), `picker-final.png` (no subtitle; split-W lockup; quiet `?`), `rules-light.png` / `rules-dark.png` (the landing's How it works wording and order; Done/Return/Esc). The fifth's alternative acknowledgement and the failure alternatives were dropped by the captain's final copy and are not shipped.
- DMG: ad-hoc arm64 `build/Write-It-Down-1.0-adhoc-arm64.dmg` rebuilt from the rebased branch; the Info.plist license configuration stayed identical. The captain approved release; the merge-bound no-mistakes run is the remaining gate.

## Launch license gate (2026-10-25, branch `fm/wid-mac-launch-flash`)

Scope: the captain reported that every launch of the shipped app showed the license card first and only then said the Mac was already active. This round proves the launch surface with a stored signed license and removes that intermediate gate. Case 58 of `docs/wid-mac-behavior.md` and D-037 of `docs/wid-decisions.md` carry the behaviour and the decision.

- Reproduced through the real launch path, not by reading code: an ad-hoc release bundle was assembled (this machine has Command Line Tools only, so `scripts/package-app.sh`'s universal build cannot run; binary, `Info.plist` and resource bundle are the packager's), run with an isolated `CFFIXED_USER_HOME`, and given a license the repo's own fixture (`scripts/qa-license-fixture.go`) signed for that install id, persisted exactly as a completed activation writes it (`licenseStatus: active`, order key, activation id, product, signed token, activation and validation stamps). The QA copy's service URL pointed at a loopback responder that answers `validate` after 2.5 s, so the launch revalidation window stays observable; the token itself is the fixture's real Ed25519 signature and passes the shipping verifier unchanged.
- DEFECT captured before the fix: window frames from launch OCR to the activation card (`Activate Write It Down`, `Checking license...`) for frames 1-8, then the picker from frame 9 onward (frame times 1792919725.331-1792919731.198). The flash lasts as long as the network round trip; the delayed responder only makes it measurable. Evidence: task directory `capture-before/` (`frame-001.png` is the reported screen, `summary.json` counts 8 activation frames and 9 picker frames).
- PASS after the fix, same harness and same 2.5 s responder: 30 frames over 6.2 s, the picker from frame 001 to frame 030, zero frames containing `Activate Write It Down`. Evidence: `capture-after/` (`frame-001.png`, `summary.json`).
- PASS deterministic, with a known-broken-state proof: `swift test --filter LicenseEntitlementTests/launchWithAStoredSignedLicensePresentsThePickerFirst` records 4 failures against the pre-fix source (`hasFullAccess == false`, `selectedSurface == .upgrade`, `RootContainerViewController` child is the activation card) and passes with the fix, including the in-flight assertion that the window is built while the revalidation is still running.
- PASS suite: `swift test` 287 tests. All license, trial, smoke and entitlement suites pass after their stale "blocked until validation" expectations were updated to the new contract (immediate access on a locally verified token, silent background revalidation). Two pre-existing failures are excluded from this change's claim because they reproduce identically on the unmodified source: `EditorFocusTests.movementCommandsDenyAndKeepCaretAtEnd` and `EditorFocusTests.imeMovementStaysWithinMarkedRange` both expect a deny that needs an active host app/key window, which this headless session does not provide. `RoomTests.firstPinyinKeyAfterAWipeThroughTheInputContext` passes with its recorded known issue. No IME, VoiceOver or full-screen session was run.
- RECORDED: the first-frame half of case 58 now runs as recorded VM acceptance - see the 2026-10-25 section above. The launch with an activated license is recorded at 50 ms AX sampling before the process exists, and the pre-fix build (the shipped 1.0 DMG) reproduces the activation card on the first frame while a build of current main does not, over three relaunches. Still PENDING: the offline re-verification and revocation paths of that case, which the rig does not yet exercise.
- Observed, pre-existing, not part of this change: on this machine the picker window measures 980x1079 pt (`CGWindowListCopyWindowInfo`) instead of the 1040x720 contract, and the pre-fix build shows the same size on both the trial path and after the card flips to the picker, so the license fix neither causes nor removes it. The launch captures therefore differ in window size between the card (1040x720) and the picker (980x1079) in the before set and are uniform in the after set. Window sizing is owned by `RootWindowController` and needs its own bounded investigation before it is treated as a shipped defect.

## Note paper round (2026-10-26, branch `fm/wid-paper-locked`)

- SUPERSEDED TONE (2026-10-27): the Mac sheet is D-069's Wheat paper, with D-073 carrying it to the Mac. Tone
  `#e9e2ce` / `#342e24`, dark quiet `#c2bfb7`, dark pen `#ffc2b4`, washes `#e8cfbb`/`#e6bca7` light and
  `#453226`/`#573428` dark. The history ladder is D-069's per-appearance contrast ladder (1/0.847/0.769 light,
  1/0.902/0.772 dark), re-stepped on an appearance change. The Note captures and parity measurements below are
  the earlier head's evidence.
  - PASS deterministic: `swift test` exit 0, and the focused run
    `swift test --filter 'PaperContrastTests|EditorFocusTests|RoomTests|SnapshotTests|ReviewRoundTests|DesignTokenTests|RoundThreeTests'`
    passed 116 tests in 7 suites with 1 recorded known issue. That run covers `historyLadderFollowsTheAppearance`,
    the ladder at 9:1 and 7:1 or better, the rendered field's mean on the Wheat tone and
    `warnTicksNeverRepaintThePaperTexture`.
  - PASS paper parity (sheet average over 10-90 % x, 55-90 % y): the live cua-driver window of the empty room
    reads `rgb(232.4,226.2,205.4)` light against `#e9e2ce` (233,226,206) and `rgb(52.1,45.7,36.0)` dark against
    `#342e24` (52,46,36). The AppKit content snapshots of the rest state read the same within 0.3.
  - PENDING: real-window captures of the typing, warning and kept states on Wheat. `scripts/qa-window.sh` stops
    at its stale exit-row geometry check. The content snapshots cover those states. A clean VM recording is
    also still pending.

Scope: D-056 as amended by D-069. The writing sheet is the Note paper on the Mac room as on the web: tone
`#dbe6ec` light / `#21272a` dark, grain 70 of 100 at size 1.00, ink `#1c1917` / `#ece7d9`, every reading role
measured against the paper, D-027's 100/22/7 fade kept, and the alarm tinting the sheet's own paper.

- PASS deterministic: `swift test` (312 tests, 27 suites, 1 recorded known issue) with `PaperContrastTests`
  (locked tones in both appearances, every reading role on the paper >= 7:1, the recorded 100/22/7 ladder and
  its fade direction, the pen red on its warn wash, the wash mix equal to the web's `color-mix`, the rendered
  field's mean within two levels of the locked tone, determinism), `EditorFocusTests.inkSpreadIsQuantisedToTheLineStep`,
  and `SnapshotTests` (every surface in light and dark, the paper patch on every plain-sheet room state within
  the 0.06 band (about 15 levels) the window bitmap allows, while the two-level tone assertion runs on the field
  render; the two light warn states measured against their wash tint, the dark warn state covered by
  `PaperContrastTests` only, `paperStaysStillWhileTyping`).
- PASS paper parity, measured off the window captures (25 px patch average, mid-paper, this head): rest light
  `rgb(219,231,236)` against `#dbe6ec` (219,230,236); rest dark `rgb(31,37,40)` against `#21272a` (33,39,42);
  warn light `rgb(221,213,215)` against the wash `#ddd3d5` (221,211,213); the writeitdown room measured the same
  day reads `rgb(218,228,234)` at rest and `rgb(221,213,216)` under the same alarm, so the two surfaces are the
  same paper within a level.
- PASS live window, every room state one run can hold, both appearances: `captures/mac-window-room-`
  `{rest,typing,warning,deleted}-{light,dark}.png` through the cua-driver daemon on the packaged ad-hoc bundle
  with an isolated `CFFIXED_USER_HOME` (theme preset), 1040x720, at the 5 minute Relaxed limit so the warn state
  could be held, keys delivered at the AX text area with `delivery_mode: foreground`. Reduce Motion was on for
  the capture run, so the wash lands at full strength instead of ramping.
- PASS content snapshots of the other room states at the same size and both appearances -
  `captures/mac-snapshot-room-*.png` (the `WID_SNAPSHOT_DIR` run): empty, typing, exit hint, warning, deleted,
  kept, copied. AppKit content snapshots, not live window captures.
- ASSERTIONS PASS, RECORDING REJECTED: `scripts/vm-journey.sh` against the packaged bundle (message-first:
  install, fixture activation, three licensed relaunches) reported `FINAL failures: 0` twice, but its own frame
  continuity check rejected both recordings (largest gap 3895 ms and 3570 ms in the guest's frame stream), so the
  recorded acceptance does not stand yet. Evidence: `vm-evidence/` and `vm-evidence2/`.
- Known, pre-existing: `scripts/qa-window.sh` exits at `FAIL: no element token for Begin` (it looks for an AX
  button labelled `Begin writing` while the picker's button is labelled `Begin`); the window captures above use
  an equivalent direct cua-driver script instead.
- PENDING: a clean VM recording (the two attempts above failed continuity, not assertions), the independent
  review of the capture set, and a real-window recording of the kept screen (covered by the content snapshots
  and `SnapshotTests.keptCopyFocusRendersInLightAndDark`).

## 1.1.1 - ⌘V dead in the licence field (2026-11-05, D-082)

Report: `data/wid-cmdv-bug/report.md`. Branch `fm/wid-cmdv-bug`; every capture named below sits in
`data/wid-cmdv-bug/captures/` and was taken inside a Tart VM on the headless Mac mini (`wid-cmdv-repro`,
guest macOS 26.6.2), never on the host GUI. Keys came from the `widrig` HID/AX rig as real key codes.

- FAIL deterministic first, on the published build: `Write-It-Down-1.1.dmg` (9,229,162 bytes, sha256
  `b5796ac1...18a6`) installed in the VM had only the app menu and Navigate, no Edit menu. In the licence
  field (`Order number or activation code`) ⌘V, ⌘A, ⌘C, ⌘X and ⌘Z were all no-ops (`02` to `08`), while
  right-click - Paste inserted the pasteboard through the text system's own menu (`09` to `12`). A
  TextEdit control in the same guest took the same keys (`13` to `15`), so the rig was sound and the app
  was the fault. Cause: AppKit delivers every standard editing command through a menu item carrying that
  key equivalent, and 1.1 had no such menu. The kept room's ⌘C already worked on 1.1 (`16`, `17`).
- PASS after the fix, same VM, ad-hoc build of this branch (universal, `CFBundleShortVersionString` 1.1),
  driven against the loopback licence fixture (`license-fixture`, product `window-qa-product`): the
  licence field takes ⌘V (`window-qa-order` pasted), ⌘A selects it (`proof-02-selected.png`), ⌘C copies
  it over a marker, ⌘X cuts it and leaves it on the pasteboard, ⌘V restores it, ⌘A plus typing replaces
  it, ⌘Z restores the replaced text (`final-02-cmdz.png`), ⇧⌘Z redoes it (`final-03-redo.png`), and the
  Edit menu names the last action (`Undo Paste`), with Paste and Select All lit and Cut/Copy greyed until
  text is selected (`final-01-edit-menu.png`).
- PASS the activation card a buyer sees on a spent trial takes the same keys and the pasted key activates
  the Mac: `proof-02-selected.png` then `proof-03-activated.png` (`This Mac is licensed.`).
- PASS the live room refuses all six: with the room writing, ⌘V left the draft and the pasteboard
  untouched, ⌘A/⌘X/⌘Z changed neither, ⌘C did not copy the live draft, typing still appended, and the
  Edit menu's six items were greyed (`final-06-room-refused.png`, `final-07-room-edit-menu.png`).
- PASS the kept room's ⌘C still copies the whole draft: with the pasteboard pre-loaded with
  `KEPT-NO-COPY-YET`, ⌘C in the kept room wrote the draft and the action read `COPIED`
  (`final-08-kept-copied.png`); clicking the sheet first and pressing ⌘C again repeated it.
- PASS deterministic: `swift test --filter "EditingCommandTests|EditorFocusTests"` reports
  `Test run with 44 tests in 2 suites passed` (exit 0), including the six new `EditingCommandTests`
  (menu shape, licence field acceptance, undo/redo through the controller, room refusal, kept-room copy,
  room undo stays disabled). `swift test --filter "RoomTests|SnapshotTests|PaperContrastTests|RoundThreeTests|ReviewRoundTests|PinyinInputTests|KeyboardFlowTests|SmokeFlowTests"` reports
  `Test run with 123 tests in 8 suites passed after 81.586 seconds with 1 known issue`, the recorded
  known issue being the pre-existing one already noted above. The remaining suites were run in three
  filtered batches (90, 60 and 9 tests) with 0 failures.
- FINDING, pre-existing: a single `swift test` over the whole package exits before it prints its summary
  in this environment (exit 0, partial log). Reproduced identically on the base commit `da262e7` in a
  clean worktree, which stops at the same `CheckoutClientTests.appStateOpensHostedCheckoutAndUsesFallbackOnlyOnError`
  after 322 passes. The filtered batches above are the deterministic evidence; the harness exit is not a
  regression from this change.
- NOT EXERCISED: IME composition through a live input method in this VM run. The rig posts Unicode
  characters directly, so enabling Apple Pinyin in the guest (`fix-09-ime-enabled.png`) did not switch
  the input source and typed text arrived as Latin. IME behaviour stays covered by `PinyinInputTests`
  (composition path, marked text, no reset of the clock) and by case 3; a real IME-in-the-room recording
  remains pending.
- NOT EXERCISED: signing, notarization and the release DMG. They stay with the 1.1.1 release run; this
  branch ships an ad-hoc build only.
- Windows: see the finding recorded for row 73 of `apps/windows/SYNC.md`. The installed build on the test
  PC is the 0.1.0.0 prototype, and its licence card is only reachable after the three free sessions, so
  Ctrl+V in that field was not exercised; Windows has no `NSMenu` and therefore no such bug class.
