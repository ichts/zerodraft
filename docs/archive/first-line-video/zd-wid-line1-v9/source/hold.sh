#!/bin/sh
export FM_HOME=/Users/ichts/firstmate-homes/first-line
cd "$FM_HOME" || exit 1
echo '---inbox---'
ls -la "$FM_HOME/state/zd-wid-launch-video-full.inbox" 2>&1 || true
find "$FM_HOME/state/zd-wid-launch-video-full.inbox" -name '*.msg' 2>/dev/null || true
echo '---hold---'
bin/fm-captain-hold.sh complete zd-wid-launch-video-full --none
echo exit:$?
