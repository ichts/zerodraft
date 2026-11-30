#!/bin/sh
# Full acceptance chain for the four final renders (run after all four DONE markers).
set -e
cd /var/tmp/2026-09-29-wid-nobksp
D=/Users/ichts/firstmate-homes/first-line/data/zd-wid-nobksp
echo "=== 1. tsc ==="
(cd tpl && npx tsc --noEmit && echo TSC-PASS)
echo "=== 2. mux four films ==="
for v in full-P full-K feed-P feed-K; do
  case $v in full-*) dur=38.0666667;; feed-*) dur=21.5166667;; esac
  python3 mux.py out/$v-silent.mp4 $D/$v.mp4 audio/m676.mp3 13.291 $dur > out/$v-mux.log 2>&1
  echo "mux $v OK"
done
echo "=== 3. ffprobe ==="
for v in full-P full-K feed-P feed-K; do
  echo "-- $v"; ffprobe -v error -show_entries stream=codec_type,width,height -show_entries format=duration -of csv=p=0 $D/$v.mp4
done
echo "=== 4. check_shots ==="
python3 check_shots.py
echo "=== 5. beatcheck ==="
python3 beatcheck_equivalent.py
echo "=== 6. shake peaks (rendered frames) ==="
python3 shake.py $D/full-P.mp4 --ref 964 --from 966 --to 985 | tail -1
python3 shake.py $D/full-K.mp4 --ref 964 --from 966 --to 985 | tail -1
python3 shake.py $D/feed-P.mp4 --ref 716 --from 718 --to 737 --square --width 1080 --height 1080 | tail -1
python3 shake.py $D/feed-K.mp4 --ref 716 --from 718 --to 737 --square --width 1080 --height 1080 | tail -1
echo "=== 7. torn-frame audit (all four) ==="
python3 audit_torn.py
echo "=== ALL ACCEPTANCE STEPS COMPLETED ==="
