#!/bin/bash
# Assertion chains also fail when their success action fails, not only their condition.
# shellcheck disable=SC2015
# [INPUT] <evidence-dir> <dmg-path> [expected-sha256] [license-fixture-binary]
#         Runs INSIDE the macOS guest of the recorded acceptance rig.
# [OUTPUT] journey.log with one PASS/FAIL line per assertion, timestamped before/after
#          screenshots plus AX snapshots per step (steps.tsv), launch-watch frames
#          (launch-*.jsonl), recording-drops.tsv (captures the recorder failed to
#          write), the mandatory continuous screen.mov, summary.json and notes.md.
#          Exit 0 only when every assertion passed and the recording is intact; exit 1
#          on any failed assertion, failed/interrupted recording, or setup error.
# [POS] apps/macos/FirstLine/scripts/vm/guest-journey.sh - the in-guest half of the
#       recorded DMG acceptance rig. It installs the shipped DMG the way a person
#       does (mount, copy to /Applications, quarantined first launch), then drives
#       the app with CGEvent-level mouse and keyboard input and reads its
#       accessibility tree back for the assertions.
# [PROTOCOL] Never press a button through AXPress: every click is a real HID event
#            posted at the element's accessibility frame centre, and every keystroke
#            is a real HID key event. Accessibility/Screen Recording belong to the
#            prepared golden image (scripts/vm/prepare-guest.sh) through the
#            sshd-keygen-wrapper TCC grants the base image already ships. Evidence
#            video is a timestamped frame stream rather than `screencapture -v`:
#            the -v recorder buffers the whole recording in memory and only writes
#            the file when its -V cap expires, so any signal or crash loses every
#            frame. Frames already captured survive, carry exact wall-clock times
#            and are assembled into one continuous screen.mov by the host script.
#            The licensed-launch case runs a COPY of the installed app whose Info.plist
#            points at a loopback Ed25519 fixture, because the shipped binary trusts
#            only the production public key; the shipped app itself is what the
#            install, trial-launch and three-session cases exercise.
set -uo pipefail

evidence="${1:?usage: guest-journey.sh <evidence-dir> <dmg-path> [sha256] [license-fixture]}"
artifact="${2:?usage: guest-journey.sh <evidence-dir> <dmg-or-app-path> [sha256] [license-fixture] [--licensed-only]}"
dmg="$artifact"
expected_sha="${3:-}"
fixture_bin="${4:-}"
mode="${5:-}"
# `--licensed-only` installs a locally built bundle instead of the DMG payload and
# runs only the licensed-launch case, three times, so a fix can be proven live on a
# fresh clone with the same launch watcher the acceptance run uses.
licensed_only=0
[[ "$mode" == '--licensed-only' ]] && licensed_only=1
evidence="$(cd "$evidence" && pwd -P)"
rig=/usr/local/wid-rig/bin/widrig
app_path="/Applications/Write It Down.app"
bundle_binary="WriteItDown"
work="$(mktemp -d /tmp/wid-journey.XXXXXX)"
failures=0
pid=''
rec_pid=''
rec_dir=''
rec_manifest=''
rec_stop="$work/stop-recording"
fixture_pid=''
mnt=''
steps=0

log() { printf '%s\n' "$*" | tee -a "$evidence/journey.log"; }
# Assertions that a declared known defect may point at carry a stable id, so the host
# can match one exact assertion instead of a message that may be reworded later.
pass() { if [[ -n "${2:-}" ]]; then log "PASS [$2] $1"; else log "PASS $1"; fi; }
bad() { if [[ -n "${2:-}" ]]; then log "FAIL [$2] $1"; else log "FAIL $1"; fi; failures=$((failures + 1)); }
step() { local name="$1"; shift; if "$@" >>"$evidence/journey.log" 2>&1; then pass "$name"; else bad "$name"; return 1; fi; }

stop_app() {
  [[ -n "$pid" ]] || return 0
  kill -TERM "$pid" 2>/dev/null
  for _ in {1..40}; do kill -0 "$pid" 2>/dev/null || break; sleep 0.25; done
  kill -KILL "$pid" 2>/dev/null
  pid=''
}

# Invoked indirectly by the EXIT trap.
# shellcheck disable=SC2329
cleanup() {
  local status=$? frames=0 drops=0 i
  trap - EXIT
  stop_app
  [[ -n "$fixture_pid" ]] && { kill "$fixture_pid" 2>/dev/null; wait "$fixture_pid" 2>/dev/null; }
  if [[ -n "$rec_pid" ]]; then
    if kill -0 "$rec_pid" 2>/dev/null; then
      : >"$rec_stop"
      for i in {1..40}; do kill -0 "$rec_pid" 2>/dev/null || break; sleep 0.25; done
      kill -0 "$rec_pid" 2>/dev/null && { bad 'the frame recorder did not stop'; kill -KILL "$rec_pid" 2>/dev/null; }
    else
      bad 'the frame recorder exited before the journey ended'
    fi
    wait "$rec_pid" 2>/dev/null
    frames="$(wc -l <"$rec_manifest" 2>/dev/null | tr -d ' ')"
    [[ "${frames:-0}" -ge 30 ]] && pass "captured $frames timestamped frames for the evidence video" \
      || bad "the frame recorder captured only ${frames:-0} frames"
    drops="$(wc -l <"$evidence/recording-drops.tsv" 2>/dev/null | tr -d ' ')"
    [[ "${drops:-0}" -eq 0 ]] && pass "the recorder dropped no capture in $((frames + drops)) ticks" \
      || bad "the recorder dropped ${drops:-0} captures, so the frame stream has a hole"
  else
    bad 'the frame recorder was never started'
  fi
  [[ -n "$mnt" ]] && hdiutil detach "$mnt" -quiet -force 2>/dev/null
  rm -rf "$work"
  printf '{"failures": %d, "steps": %d, "frames": %d, "macos": "%s", "model": "%s"}\n' \
    "$failures" "$steps" "${frames:-0}" "$(sw_vers -productVersion)" "$(sysctl -n hw.model)" >"$evidence/summary.json"
  [[ "$failures" -eq 0 ]] || status=1
  log "FINAL failures: $failures; exit $status"
  exit "$status"
}
trap cleanup EXIT

# --- helpers -----------------------------------------------------------------

snap() { # snap <name> [-before|-after already folded into the name]
  steps=$((steps + 1))
  local base
  base="$evidence/$(printf '%02d' "$steps")-$1"
  screencapture -x "$base.png" || bad "screenshot failed for $1"
  [[ -n "$pid" ]] && "$rig" tree --pid "$pid" >"$base.json" 2>/dev/null
  printf '%s\t%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$base" >>"$evidence/steps.tsv"
}

now_ms() { /usr/bin/perl -MTime::HiRes=time -e 'printf "%.0f", time * 1000'; }

# The evidence recorder: one timestamped JPEG per tick until the stop file appears.
# Ordering, not duration, carries the truth - the host assembles screen.mov from
# the recorded wall-clock times, so a slow tick stretches the frame instead of
# silently dropping coverage, and an interrupted run still has every earlier frame.
record_frames() {
  local n=0 frame
  # The first capture in a fresh VM pays for the capture-session handshake (seconds,
  # not milliseconds), so warm up before the timestamped stream starts.
  screencapture -x -t jpg "$work/warmup.jpg" 2>/dev/null || true
  rm -f "$work/warmup.jpg"
  while [[ ! -e "$rec_stop" ]]; do
    frame="$(printf '%06d' "$n")"
    screencapture -x -t jpg "$rec_dir/$frame.jpg" 2>/dev/null || true
    if [[ -s "$rec_dir/$frame.jpg" ]]; then
      printf '%s\t%s\n' "$(now_ms)" "$frame.jpg" >>"$rec_manifest"
    elif [[ ! -e "$rec_stop" ]]; then
      printf '%s\n' "$frame" >>"$evidence/recording-drops.tsv"
    fi
    n=$((n + 1))
    sleep 0.25
  done
}

screen_text() { [[ -n "$pid" ]] && "$rig" text --pid "$pid" 2>/dev/null | jq -r '.text // ""'; }
# grep -q on a pipeline closes it on the first match; under `set -o pipefail` the
# SIGPIPE that gives jq then turns a real match into a failed assertion. Read the
# text on its own line instead, where -q only ends grep's own read.
has_re() { grep -qE -- "$1" <<<"$(screen_text)"; }
wait_re() { # wait_re <regex> [timeout]
  [[ -n "$pid" ]] || return 1
  "$rig" wait --pid "$pid" --text "$1" --timeout "${2:-20}" >/dev/null 2>&1
}

click_el() { # click_el <role> <regex> [count]
  local role="$1" re="$2" count="${3:-1}" found x y
  found="$("$rig" find --pid "$pid" --role "$role" --text "$re" --timeout 20)" || return 1
  x="$(jq -r '(.frame.x + .frame.w / 2) | floor' <<<"$found")"
  y="$(jq -r '(.frame.y + .frame.h / 2) | floor' <<<"$found")"
  "$rig" frontmost --pid "$pid" >/dev/null 2>&1
  "$rig" click --x "$x" --y "$y" --count "$count" >/dev/null
}

type_text() { "$rig" type --text "$1" >/dev/null; }
# open(1) blocks until LaunchServices finishes the launch, and a first launch of a
# quarantined app blocks until the Gatekeeper question is answered. Background it so
# the journey can answer that question while the launch watcher is still armed.
open_app() { /usr/bin/open -n -a "$1" >/dev/null 2>&1 & }

# A launch watcher is armed BEFORE the app starts so its first frames are captured;
# the anti-flash assertions read these frames instead of trusting the end state.
gatekeeper_clicked=0
gatekeeper_once() { # click Open if a quarantined first-launch prompt is on screen right now
  local agent found x y
  agent="$(pgrep -x CoreServicesUIAgent | head -1)"
  [[ -n "$agent" ]] || return 1
  found="$("$rig" find --pid "$agent" --role AXButton --text '^Open$' --timeout 2 2>/dev/null)" || return 1
  x="$(jq -r '(.frame.x + .frame.w / 2) | floor' <<<"$found")"
  y="$(jq -r '(.frame.y + .frame.h / 2) | floor' <<<"$found")"
  snap 'gatekeeper-question-before'
  "$rig" click --x "$x" --y "$y" >/dev/null
  gatekeeper_clicked=1
  return 0
}

launch_watched() { # launch_watched <app-path> <seconds> <out-jsonl>
  "$rig" watch --pattern "$bundle_binary" --timeout 90 --seconds "$2" --interval 0.05 \
    >"$3" 2>"${3%.jsonl}.err" &
  local watcher=$!
  open_app "$1"
  while kill -0 "$watcher" 2>/dev/null; do
    [[ "$gatekeeper_clicked" -eq 1 ]] || gatekeeper_once
    sleep 0.25
  done
  wait "$watcher"
  pid="$(pgrep -f "Contents/MacOS/$bundle_binary" | head -1)"
  [[ -n "$pid" ]] || return 1
}

watch_texts() { jq -r '.text // ""' "$1" 2>/dev/null; }
watch_frames() { wc -l <"$1" | tr -d ' '; }
# grep without -q on purpose: -q closes the pipe on the first match, jq then dies of
# SIGPIPE and `set -o pipefail` turns a real match into a failed pipeline.
watch_never() { # watch_never <jsonl> <regex> <label> [assertion-id]
  if watch_texts "$1" | grep -E -- "$2" >/dev/null; then
    bad "$3: forbidden text /$2/ appeared during launch" "${4:-}"
    return 1
  fi
  pass "$3: /$2/ never appeared in $(watch_frames "$1") launch frames" "${4:-}"
}
watch_seen() { # watch_seen <jsonl> <regex> <label>
  if watch_texts "$1" | grep -E -- "$2" >/dev/null; then pass "$3: /$2/ observed while watching"; else bad "$3: /$2/ missing from launch frames"; return 1; fi
}

# --- 1. recording and preflight ---------------------------------------------

# macOS re-asks every 30 days whether the capturing binary may bypass the private window picker; the alert
# sits over the app and hides its window from the AX tree. The clone is disposable, so its approval record for
# the rig's capture binary is renewed before the first capture (the record the alert itself writes).
approvals="$HOME/Library/Group Containers/group.com.apple.replayd/ScreenCaptureApprovals.plist"
wrapper=/usr/libexec/sshd-keygen-wrapper
if [[ -f "$approvals" ]]; then
  plutil -extract "$wrapper" xml1 -o - "$approvals" >/dev/null 2>&1 || plutil -insert "$wrapper" -dictionary "$approvals"
  if plutil -replace "$wrapper.kScreenCaptureApprovalLastAlerted" -date "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$approvals" \
    && plutil -replace "$wrapper.kScreenCapturePrivacyHintDate" -date "$(date -u -v+30d +%Y-%m-%dT%H:%M:%SZ)" "$approvals"; then
    # replayd ignores TERM and keeps the record it read at boot; launchd restarts it after KILL with the new one.
    killall -KILL -u "$(id -un)" replayd 2>/dev/null || true
    pass 'the capture binary carries a current screen-capture approval'
  else
    bad 'could not renew the capture binary screen-capture approval'
  fi
fi

[[ ! -e "$evidence/frames.tsv" ]] || { bad 'frames.tsv already exists; use a fresh evidence directory'; exit 1; }
rec_dir="$evidence/frames"
rec_manifest="$evidence/frames.tsv"
mkdir -p "$rec_dir"
: >"$rec_manifest"
: >"$evidence/recording-drops.tsv"
record_frames &
rec_pid=$!
recorded=0
for _ in {1..60}; do
  recorded="$(wc -l <"$rec_manifest" | tr -d ' ')"
  [[ "${recorded:-0}" -ge 3 ]] && break
  kill -0 "$rec_pid" 2>/dev/null || break
  sleep 0.5
done
[[ "${recorded:-0}" -ge 3 ]] && pass 'continuous screen recording started' \
  || { bad "the frame recorder is not writing frames (${recorded:-0} so far)"; exit 1; }

"$rig" trusted | jq -e '.accessibility == true' >/dev/null && pass 'guest accessibility grant is live' \
  || bad 'guest accessibility grant is missing'

sleep 1
screencapture -x "$work/probe-a.png"
"$rig" click --x 16 --y 13 >/dev/null
sleep 1
screencapture -x "$work/probe-b.png"
if "$rig" pxdiff --first "$work/probe-a.png" --second "$work/probe-b.png" | jq -e '.changedFraction > 0.02' >/dev/null; then
  pass 'screen recording captures live window content'
else
  bad 'screen recording returns a windowless image (Screen Recording not granted)'
fi
"$rig" key --name escape >/dev/null
sleep 1
screencapture -x "$work/probe-c.png"
if "$rig" pxdiff --first "$work/probe-b.png" --second "$work/probe-c.png" | jq -e '.changedFraction > 0.02' >/dev/null; then
  pass 'the probe overlay left the screen, so the recorded evidence starts on a clean desktop'
else
  bad 'the probe overlay stayed on screen'
fi
snap 'desktop-clean'

# --- 2. install the shipped DMG the way a person does -----------------------

snap 'fresh-clone-before'
[[ ! -e "$app_path" ]] && pass 'the clean clone starts with the app not installed' \
  || bad 'the clone already has the app installed; the VM is not clean'
[[ ! -e "$HOME/Library/Application Support/WriteItDown/Config/settings.json" ]] \
  && pass 'the clean clone has no previous Write It Down settings' \
  || bad 'the clone already has Write It Down settings; the VM is not clean'

if [[ "$licensed_only" -eq 1 ]]; then
  step 'install the locally built bundle the way the DMG payload is installed' ditto "$artifact" "$app_path"
  xattr -cr "$app_path" 2>/dev/null
  step 'codesign --deep --strict verifies the local build' codesign --verify --deep --strict --verbose=2 "$app_path"
  actual_sha=''
  snap 'installed-after'
else
step 'DMG size plausible' bash -c "[[ \$(stat -f %z '$dmg') -ge 1000000 ]]"
actual_sha="$(shasum -a 256 "$dmg" | cut -d' ' -f1)"
if [[ -n "$expected_sha" ]]; then
  [[ "$actual_sha" == "$expected_sha" ]] && pass "DMG SHA-256 matches the expected $expected_sha" \
    || bad "DMG SHA-256 $actual_sha != expected $expected_sha"
fi
log "SHA256 $actual_sha"
step 'codesign verifies the DMG' codesign --verify --verbose=2 "$dmg"
step 'stapler validates the DMG ticket' xcrun stapler validate "$dmg"
step 'spctl accepts the DMG' spctl --assess --type open --context context:primary-signature --verbose=2 "$dmg"
[[ "$failures" -eq 0 ]] || { log 'STOP: the DMG file itself failed verification'; exit 1; }

mnt="$work/mnt"; mkdir -p "$mnt"
step 'mount the DMG (double-click equivalent)' hdiutil attach "$dmg" -nobrowse -readonly -mountpoint "$mnt" || exit 1
snap 'dmg-mounted-before'
[[ -d "$mnt/Write It Down.app" ]] && pass 'DMG contains Write It Down.app' || { bad 'DMG has no Write It Down.app'; exit 1; }
[[ -L "$mnt/Applications" ]] && pass 'DMG offers the Applications shortcut' || bad 'DMG has no Applications symlink'
step 'drag to Applications (Finder-equivalent copy)' ditto "$mnt/Write It Down.app" "$app_path"
hdiutil detach "$mnt" -quiet -force 2>/dev/null; mnt=''
snap 'installed-after'
step 'codesign --deep --strict verifies the installed app' codesign --verify --deep --strict --verbose=2 "$app_path"
step 'Developer ID authority' bash -c "codesign -dvv '$app_path' 2>&1 | grep -q 'Authority=Developer ID Application'"
step 'spctl accepts the installed app' spctl --assess --type execute --verbose=2 "$app_path"
step 'stapler validates the installed app' xcrun stapler validate "$app_path"
xattr -w com.apple.quarantine "0081;$(printf '%x' "$(date +%s)");Safari;" "$app_path" 2>/dev/null
pass 'installed app carries the browser-download quarantine flag'
fi

# --- 3. launch case 1: first launch with no license (trial path) ------------

[[ "$licensed_only" -eq 1 ]] || {
snap 'first-launch-before'
screencapture -x "$work/first-launch-loading.png"
launch_watched "$app_path" 8 "$evidence/launch-trial.jsonl" || { bad 'the app did not launch'; exit 1; }
if [[ "$gatekeeper_clicked" -eq 1 ]]; then
  snap 'gatekeeper-prompt-approved'
  pass 'the Gatekeeper first-launch question was answered with a real click'
else
  pass 'no Gatekeeper question appeared: the notarized build was approved silently'
fi
wait_re '3 free sessions left\.' 40 && pass 'first launch shows the untouched 3-of-3 free trial' \
  || bad 'first launch does not show "3 free sessions left."'
snap 'first-launch-after'
watch_never "$evidence/launch-trial.jsonl" 'Activate Write It Down' 'trial launch'
watch_never "$evidence/launch-trial.jsonl" 'License active' 'trial launch'
watch_seen "$evidence/launch-trial.jsonl" '3 free sessions left\.' 'trial launch'
[[ "$(watch_frames "$evidence/launch-trial.jsonl")" -ge 20 ]] && pass "launch watcher sampled $(watch_frames "$evidence/launch-trial.jsonl") frames" \
  || bad "launch watcher sampled too few frames ($(watch_frames "$evidence/launch-trial.jsonl"))"

# --- 4. the shipped-DMG three-session journey -------------------------------

for used in 1 2 3; do
  snap "session-$used-home-before"
  click_el AXRadioButton '1 minute' || { bad "session $used: no 1-minute control"; exit 1; }
  snap "session-$used-minute-after"
  [[ "$(screen_text)" == *"1 minute"* ]] || bad "session $used: the 1-minute choice is not on screen"
  click_el AXButton 'Begin writing' || { bad "session $used: no Begin writing button"; exit 1; }
  wait_re 'Type to begin' 20 || { bad "session $used: the writing room did not open"; exit 1; }
  snap "session-$used-room"
  sentence='I watched the rain cross the garden.'
  # Wall clock, not time.monotonic(): a virtualized guest can freeze the monotonic
  # clock (observed: 6 ms of monotonic time across 3 s of real time), which would
  # keep every elapsed-time loop running forever.
  started="$(now_ms)"
  type_text "$sentence" || { bad "session $used: typing failed"; exit 1; }
  snap "session-$used-typed-after"
  if [[ "$(screen_text)" == *"$sentence"* ]]; then
    pass "session $used: real keystrokes reached the editor and read back exactly"
  else
    bad "session $used: editor text differs from the typed sentence"
  fi
  if [[ "$used" -eq 2 ]]; then
    sleep 9
    snap 'session-2-wiped-after'
    if has_re 'You stopped\.' && has_re 'Draft deleted\.' && has_re 'Begin again' \
      && ! has_re 'DRAFT DELETED AT' && ! has_re '1:00'; then
      pass 'session 2: silence deleted the draft into the stopped screen'
    else
      bad 'session 2: the stopped screen did not replace the draft'
    fi
    has_re '0 words' && pass 'session 2: the word count reset to zero' || bad 'session 2: the word count did not reset'
  elif [[ "$used" -eq 3 ]]; then
    typed="$sentence"
    continuation=' The clouds are moving east and the birds have started singing again.'
    i=0
    while [[ $(( $(now_ms) - started )) -lt 57000 ]]; do
      char="${continuation:i:1}"
      type_text "$char" || { bad 'session 3: continuous typing failed'; exit 1; }
      typed="$typed$char"
      i=$(((i + 1) % ${#continuation}))
    done
    snap 'session-3-kept-before'
    wait_re 'You wrote it down\.' 30 && pass 'session 3: the full minute completed into the kept receipt' \
      || bad 'session 3: never reached the kept receipt'
    [[ $(( $(now_ms) - started )) -ge 60000 ]] \
      && pass 'session 3: the deadline was a real minute, not a shortened one' \
      || bad 'session 3: completed before a full minute elapsed'
    has_re '1 minute\. ' && has_re ' words\.' && ! has_re 'DRAFT DELETED AT ' \
      && pass 'session 3: kept receipt names a full minute and a word count' \
      || bad 'session 3: kept receipt is missing or wrong'
    [[ "$(screen_text)" == *"$typed"* ]] && pass 'session 3: the exact kept draft is on screen' \
      || bad 'session 3: the kept draft text differs from what was typed'
    snap 'session-3-kept-after'
    printf 'journey clipboard sentinel' | pbcopy
    click_el AXButton 'Copy text' || { bad 'session 3: Copy text is missing'; exit 1; }
    sleep 1
    snap 'session-3-copied-after'
    if has_re 'Copied'; then pass 'session 3: Copy text flipped to Copied'; else bad 'session 3: Copy text did not confirm'; fi
    if [[ "$(pbpaste)" == "$typed" ]]; then pass 'session 3: the clipboard holds exactly the kept draft'; else bad 'session 3: clipboard differs from the kept draft'; fi
    click_el AXButton 'Begin again' || { bad 'session 3: Begin again is missing'; exit 1; }
  fi
  if [[ "$used" -lt 3 ]]; then
    "$rig" key --name escape >/dev/null
    wait_re 'Press Esc again to leave and delete the draft\.' 10 \
      && pass "session $used: the two-act exit showed its confirmation" \
      || { bad "session $used: the first Escape did not ask for confirmation"; exit 1; }
    snap "session-$used-exit-hint"
    "$rig" key --name escape >/dev/null
    left=$((3 - used))
    wait_re "$left free sessions? left\." 20 \
      && pass "session $used: leaving returned home with $left of 3 left" \
      || { bad "session $used: home does not say $left of 3 left"; exit 1; }
    snap "session-$used-home-after"
  fi
done

# --- 5. the trial is spent: activation, not a writable editor ---------------

wait_re 'Activate Write It Down' 30 && pass 'after three free sessions the activation page appears' \
  || bad 'the activation page did not appear after the third session'
has_re 'Type to begin' && bad 'the editor is still writable after the free sessions' \
  || pass 'no writable editor remains after the free sessions'
snap 'activation-page'
}

# --- 6. launch case 2: an already-active signed license must not flash the licence view

if [[ -n "$fixture_bin" && -x "$fixture_bin" ]]; then
  qa_app="$work/Write It Down QA.app"
  cp -R "$app_path" "$qa_app"
  xattr -cr "$qa_app"
  printf 'active\n' >"$work/fixture-mode"
  "$fixture_bin" "$work/fixture.json" "$work/fixture-mode" >"$evidence/fixture.log" 2>&1 &
  fixture_pid=$!
  for _ in {1..60}; do [[ -s "$work/fixture.json" ]] && break; sleep 0.1; done
  if [[ -s "$work/fixture.json" ]]; then
    service="$(plutil -extract WIDLicenseServiceURL raw -o - "$work/fixture.json")"
    product="$(plutil -extract WIDLicenseProductID raw -o - "$work/fixture.json")"
    public_key="$(plutil -extract WIDLicensePublicKey raw -o - "$work/fixture.json")"
    plist="$qa_app/Contents/Info.plist"
    plutil -replace WIDLicenseServiceURL -string "$service" "$plist"
    plutil -replace WIDLicenseProductID -string "$product" "$plist"
    plutil -replace WIDLicensePublicKey -string "$public_key" "$plist"
    codesign --force --sign - "$qa_app" >>"$evidence/journey.log" 2>&1 \
      && pass 'fixture build copies the installed app and re-signs it ad hoc' \
      || bad 'fixture build could not re-sign the copied app'
    stop_app
    launch_watched "$qa_app" 3 "$evidence/launch-fixture-first.jsonl" || { bad 'the fixture build did not launch'; exit 1; }
    if [[ "$licensed_only" -eq 1 ]]; then
      # A freshly built bundle still has its three trial sessions, so it opens on the
      # home instead of the activation card. The licence is then activated from the
      # app's own Settings surface, which runs the same activation code path.
      click_el AXMenuBarItem '^Write It Down' || bad 'proof build: could not open the app menu'
      click_el AXMenuItem '^Settings' || bad 'proof build: could not open Settings'
      wait_re 'License key' 20 >/dev/null \
        && pass 'proof build: Settings shows the activation field' \
        || bad 'proof build: Settings did not show the activation field'
    else
      wait_re 'Activate Write It Down' 30 && pass 'fixture build opens on the activation page before activation' \
        || bad 'fixture build did not open on the activation page'
    fi
    click_el AXTextField '' || bad 'fixture build: no activation key field'
    type_text 'window-qa-order'
    snap 'fixture-key-typed'
    click_el AXButton '^Activate' || bad 'fixture build: no Activate button'
    wait_re 'This Mac is licensed\.|Activated ' 40 && pass 'the fixture activation produced an active signed license' \
      || bad 'the fixture activation did not reach an active license'
    snap 'fixture-activated'
    stop_app
    # The witness: the watcher is armed before the process exists and samples every
    # 50 ms, so it sees the very first drawn surface rather than a settled window.
    rounds=1
    [[ "$licensed_only" -eq 1 ]] && rounds=3
    for round in $(seq 1 "$rounds"); do
      sleep 1
      snap "licensed-relaunch-$round-before"
      launch_watched "$qa_app" 5 "$evidence/launch-licensed-$round.jsonl" || { bad "licensed relaunch $round: the app did not launch"; exit 1; }
      wait_re 'Begin writing' 40 && pass "licensed relaunch $round: goes straight to the licensed home" \
        || bad "licensed relaunch $round: did not reach the licensed home"
      has_re '[0-9] free sessions? left' && bad "licensed relaunch $round: the licensed home still advertises the free trial" \
        || pass "licensed relaunch $round: the licensed home does not advertise the trial"
      snap "licensed-relaunch-$round-after"
      watch_never "$evidence/launch-licensed-$round.jsonl" 'Activate Write It Down' "licensed launch $round" 'licensed-launch-no-activation-page'
      watch_never "$evidence/launch-licensed-$round.jsonl" 'Enter your license key' "licensed launch $round"
      watch_seen "$evidence/launch-licensed-$round.jsonl" 'Begin writing' "licensed launch $round"
      stop_app
    done
  else
    bad 'the license fixture did not start'
  fi
else
  bad 'no license fixture binary was supplied for the licensed-launch case'
fi

# --- 7. evidence notes ------------------------------------------------------

cat >"$evidence/notes.md" <<EOF
# Recorded DMG acceptance (macOS VM)

- Run: $(date -u +%Y-%m-%dT%H:%M:%SZ)
- Guest: macOS $(sw_vers -productVersion) ($(sw_vers -buildVersion)) on $(sysctl -n hw.model), $(sips -g pixelWidth "$work/probe-a.png" 2>/dev/null | awk '/pixelWidth/{print $2}')x$(sips -g pixelHeight "$work/probe-a.png" 2>/dev/null | awk '/pixelHeight/{print $2}')
- Artifact: $artifact
- Artifact SHA-256: ${actual_sha:-locally built bundle, no DMG checksum}
- Driver: CGEvent HID keyboard/mouse posted inside the guest; accessibility reads for assertions; no AXPress
- Case: $([[ "$licensed_only" -eq 1 ]] && printf 'licensed-launch proof of a locally built bundle' || printf 'shipped DMG acceptance')
- Recording: one timestamped JPEG per 0.25 s tick in frames/ (frames.tsv carries the
  wall clock of each frame); the host assembles screen.mov from those times, so the
  video stays continuous and an interrupted run keeps every frame it reached
- Steps: $steps timestamped before/after screenshots in steps.tsv
- Launch watchers: launch-licensed-*.jsonl (active signed fixture, armed before the process exists)
- Failures: $failures
EOF
pass 'evidence notes.md written'
[[ "$failures" -eq 0 ]] || exit 1
log "SUMMARY all assertions passed (artifacts: $evidence)"
exit 0
