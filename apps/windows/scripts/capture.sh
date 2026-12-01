#!/bin/sh
# One command per display scale: builds the room, runs every state on vivobook-1 at SCALE percent, restores the
# machine's scale, and measures the captures (scripts/measure.py). Evidence: $WID_EVIDENCE/cap<SCALE>[-broken-<mode>]/.
#   usage: scripts/capture.sh 100|125|150        known-broken proof: WID_BREAK=anchor35 scripts/capture.sh 150
set -e
WIDHOST=${WID_HOST:-vivobook-1}   # the Windows test PC (ssh alias)
R=$(cd "$(dirname "$0")/.." && pwd)
EV=${WID_EVIDENCE:-${TMPDIR:-/tmp}/wid-windows-evidence}; export WID_EVIDENCE=$EV
S=${1:-150}
cd "$R"
TAGS=""; [ -n "$WID_BREAK" ] && TAGS=" imebreak"
CAP_EXE='C:\wid\stage\wid-cap.exe'   # WID_PREBUILT_EXE: an exe already on the PC (Smart App Control blocks a rebuilt one, see ime-suite.sh)
if [ -n "$WID_PREBUILT_EXE" ]; then CAP_EXE=$WID_PREBUILT_EXE; else
  GOOS=windows GOARCH=amd64 go build -tags "widqa$TAGS" -ldflags "-H=windowsgui" -o ${TMPDIR:-/tmp}/wid-cap.exe ./cmd/wid
  scp -q ${TMPDIR:-/tmp}/wid-cap.exe $WIDHOST:C:/wid/stage/wid-cap.exe
fi
GOOS=windows GOARCH=amd64 go build -ldflags "-H=windowsgui" -o cmd/drv/drv.exe ./cmd/drv
NAME=cap$S${WID_BREAK:+-broken-$WID_BREAK}
python3 scripts/mkcapture.py "$S" "$NAME" "$CAP_EXE" > ${TMPDIR:-/tmp}/$NAME.txt
[ -n "$WID_BREAK" ] && { printf "setenv WID_BREAK=%s\n" "$WID_BREAK"; cat ${TMPDIR:-/tmp}/$NAME.txt; } > ${TMPDIR:-/tmp}/$NAME.brk && mv ${TMPDIR:-/tmp}/$NAME.brk ${TMPDIR:-/tmp}/$NAME.txt || true
for attempt in 1 2 3; do
  scripts/run-drv.sh "$NAME" ${TMPDIR:-/tmp}/$NAME.txt 240 >/dev/null || echo "driver run failed on attempt $attempt" >&2
  [ -s "$EV/$NAME/app-$S-a.log" ] && break
done
python3 scripts/measure.py "$EV/$NAME" "$S"
