#!/usr/bin/env bash
# [INPUT] cua-driver on PATH and /Applications/CuaDriver.app.
# [OUTPUT] exit 0 once the cua-driver daemon runs with accessibility and screen recording; exit 1 with the raw status.
# [POS] apps/macos/FirstLine/scripts/cua-ready.sh - the one readiness gate for qa-window.sh and dmg-journey.sh.
# [PROTOCOL] A stopped daemon reports daemon_running false and no grants, which is not a missing permission: start it
#            through LaunchServices (the app holds the TCC grants, a bare binary does not) and read the status again.
set -euo pipefail
status() { cua-driver permissions status --json 2>/dev/null || true; }
s="$(status)"
if jq -e '.daemon_running == false' >/dev/null 2>&1 <<<"$s"; then
  open -gj -a /Applications/CuaDriver.app --args serve --no-overlay
  for _ in {1..40}; do
    s="$(status)"
    jq -e '.daemon_running != false' >/dev/null 2>&1 <<<"$s" && break
    sleep 0.25
  done
fi
if ! jq -e '.accessibility == true and .screen_recording == true' >/dev/null 2>&1 <<<"$s"; then
  echo "cua-driver is not ready (accessibility and screen recording must both be true): $s" >&2
  exit 1
fi
