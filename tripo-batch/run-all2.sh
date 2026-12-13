#!/bin/bash
# Robuster Tripo-Batch: 2 parallel, Heartbeat, auto-GLB-Kopie.
cd /home/chris/.openclaw/.openclaw/workspace/wwfp-website
export PATH="/home/chris/.npm-global/bin:$PATH"
LOG="tripo-batch/batch2.log"
STYLE=", clean single object centered on plain white background, fully visible from all sides, no flat back, game-ready 3D model"
echo "$(date '+%H:%M:%S') START $(wc -l < tripo-batch/prompts.txt) assets" > "$LOG"
# Heartbeat-Thread
( while true; do echo "$(date '+%H:%M:%S') heartbeat" >> "$LOG"; sleep 30; done ) &
HB=$!

run_one() {
  local NAME="$1" PROMPT="$2"
  local ALOG="tripo-batch/${NAME}.log"
  echo "$(date '+%H:%M:%S') [$NAME] start" >> "$LOG"
  > "$ALOG"
  local IMG MV
  IMG=$(tripo generate text-to-image "$PROMPT$STYLE" --json --yes --no-open --quiet 2>>"$ALOG")
  local IMG_TID=$(printf '%s' "$IMG" | python3 -c "import json,sys; print(json.load(sys.stdin)['task_id'])" 2>>"$ALOG")
  if [ -z "$IMG_TID" ]; then echo "$(date '+%H:%M:%S') [$NAME] IMG-FAIL" >> "$LOG"; echo "IMG_FAIL: $IMG" >> "$ALOG"; return 1; fi
  MV=$(tripo generate image-to-multiview "$IMG_TID" --json --yes --no-open --quiet 2>>"$ALOG")
  local MV_TID=$(printf '%s' "$MV" | python3 -c "import json,sys; print(json.load(sys.stdin)['task_id'])" 2>>"$ALOG")
  if [ -z "$MV_TID" ]; then echo "$(date '+%H:%M:%S') [$NAME] MV-FAIL" >> "$LOG"; echo "MV_FAIL: $MV" >> "$ALOG"; return 1; fi
  tripo generate multiview-to-model "$MV_TID" --model tripo-p2 --json --yes --no-open --quiet > "tripo-batch/${NAME}.json" 2>>"$ALOG"
  if python3 -c "import json; assert json.load(open('tripo-batch/${NAME}.json'))['status']=='success'" 2>>"$ALOG"; then
    local GLB=$(python3 -c "import json; print(json.load(open('tripo-batch/${NAME}.json'))['model_file'])")
    cp "$GLB" "public/globe/assets/${NAME}.glb"
    cp "$(dirname "$GLB")/preview.png" "public/globe/assets/${NAME}.png" 2>/dev/null
    echo "$(date '+%H:%M:%S') [$NAME] OK -> public/globe/assets/${NAME}.glb" >> "$LOG"
  else
    echo "$(date '+%H:%M:%S') [$NAME] MODEL-FAIL" >> "$LOG"
    return 1
  fi
}

i=0
while IFS='|' read -r name prompt; do
  [ -z "$name" ] && continue
  run_one "$name" "$prompt" &
  i=$((i+1))
  if [ $((i % 2)) -eq 0 ]; then wait -n; fi
done < tripo-batch/prompts.txt
wait
kill $HB 2>/dev/null
echo "$(date '+%H:%M:%S') ALLE-FERTIG" >> "$LOG"
tripo balance --json >> "$LOG" 2>&1
