#!/bin/bash
cd /var/tmp/2026-10-06-wid-line1-v7/tpl
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for job in "Open7FullP full-P" "Open7FullK full-K" "Open7FeedP feed-P" "Open7FeedK feed-K"; do
  set -- $job
  echo "=== $2 start $(date +%H:%M:%S) ===" >> ../render-v7.log
  npx remotion render "$1" "../out/$2-silent.mp4" --concurrency=1 --gl=swangle --browser-executable="$CHROME" >> "../$2-render.log" 2>&1
  echo "=== $2 exit=$? $(date +%H:%M:%S) ===" >> ../render-v7.log
done
echo "ALL RENDERS DONE $(date +%H:%M:%S)" >> ../render-v7.log
