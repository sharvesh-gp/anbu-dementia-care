#!/bin/bash
# Re-runs the frame renderer until every frame exists (it skips frames already on disk).
cd /c/Bhuvana/Learn/claude/bee_process/anbu
TOTAL=$(node -e "console.log(require('./video/timeline.json').total)")
NEED=$(node -e "console.log(Math.round($TOTAL*25))")
for i in $(seq 1 60); do
  node video/render.mjs frames 0 $TOTAL 25 >> video/frames.log 2>&1
  n=$(ls video/frames | wc -l); echo "pass $i: $n/$NEED frames" >> video/frames.log
  [ "$n" -ge "$NEED" ] && break
done
