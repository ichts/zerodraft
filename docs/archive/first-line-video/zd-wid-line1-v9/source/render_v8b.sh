#!/bin/bash
cd /var/tmp/2026-10-07-wid-line1-v8b/tpl
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for job in "Open8FullK full-K" "Open8FeedK feed-K"; do
  set -- $job
  echo "=== $2 start $(date +%H:%M:%S) ===" >> ../render-v8b.log
  npx remotion render "$1" "../out/$2-silent.mp4" --concurrency=1 --gl=swangle --browser-executable="$CHROME" >> "../$2-render.log" 2>&1
  echo "=== $2 exit=$? $(date +%H:%M:%S) ===" >> ../render-v8b.log
done
echo "ALL RENDERS DONE $(date +%H:%M:%S)" >> ../render-v8b.log
