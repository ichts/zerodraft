#!/bin/sh
# Fails when a source file is longer than 1000 lines.
# Files that were already longer are in file-size.txt with their line count.
# They may not grow. When one shrinks, this script lowers its count: commit that.
set -eu
list=$(cd "$(dirname "$0")" && pwd)/file-size.txt
cd "$(git rev-parse --show-toplevel)"
git ls-files -coz --exclude-standard -- '*.go' '*.templ' '*.ts' '*.tsx' '*.js' '*.mjs' '*.css' '*.swift' '*.py' '*.sh' '*.c' '*.h' ':!*third_party/*' ':!*vendor/*' |
  { xargs -0 wc -l 2>/dev/null || true; } |
  awk -v limit=1000 -v list="$list" '
    BEGIN { while ((getline line < list) > 0) { i = index(line, " "); max[substr(line, i + 1)] = line + 0 } close(list) }
    { n = $1; f = $0; sub(/^ *[0-9]+ /, "", f) }
    n <= limit || f == "total" { next }
    { head = ""; for (i = 0; i < 3 && (getline line < f) > 0; i++) head = head line; close(f) }
    head ~ /[Gg]enerated (by|from)/ { next }
    !(f in max) { print f ": " n " lines, the limit is " limit ". Split it."; bad = 1; next }
    n > max[f] { print f ": " n " lines, it was " max[f] ". Move code out before adding more."; bad = 1; next }
    { if (n < max[f]) print f ": lowered from " max[f] " to " n; out = out n " " f "\n" }
    END { if (bad) exit 1; printf "%s", out > list }'
