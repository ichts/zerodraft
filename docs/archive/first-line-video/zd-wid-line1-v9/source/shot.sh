#!/bin/sh
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT="/Users/ichts/firstmate-homes/first-line/data/zd-wid-launch-video-full"
URL="file://${OUT}/launch-video.html"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1440,900 --screenshot="${OUT}/html-1440x900.png" "$URL"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1440,2400 --screenshot="${OUT}/html-1440-full.png" "$URL"
ls -la "${OUT}/html-1440x900.png" "${OUT}/html-1440-full.png"
