#!/bin/bash
cd /home/chris/.openclaw/.openclaw/workspace/wwfp-website
export PATH="/home/chris/.npm-global/bin:$PATH"
LOG="tripo-batch/retry.log"
STYLE=", clean single object centered on plain white background, fully visible from all sides, no flat back, game-ready 3D model"
echo "$(date '+%H:%M:%S') RETRY-START" > "$LOG"
for NAME in bruecke brunnen lade jenny hase; do
  PROMPT=$(grep "^${NAME}|" tripo-batch/prompts.txt | cut -d'|' -f2-)
  [ -z "$PROMPT" ] && { echo "[$NAME] kein Prompt" >> "$LOG"; continue; }
  echo "$(date '+%H:%M:%S') [$NAME] start" >> "$LOG"
  IMG=$(tripo generate text-to-image "$PROMPT$STYLE" --json --yes --no-open --quiet 2>tripo-batch/${NAME}.retry.log)
  IMG_TID=$(printf '%s' "$IMG" | python3 -c "import json,sys; print(json.load(sys.stdin)['task_id'])" 2>>tripo-batch/${NAME}.retry.log)
  if [ -z "$IMG_TID" ]; then echo "$(date '+%H:%M:%S') [$NAME] IMG-FAIL" >> "$LOG"; sleep 20; continue; fi
  MV=$(tripo generate image-to-multiview "$IMG_TID" --json --yes --no-open --quiet 2>>tripo-batch/${NAME}.retry.log)
  MV_TID=$(printf '%s' "$MV" | python3 -c "import json,sys; print(json.load(sys.stdin)['task_id'])" 2>>tripo-batch/${NAME}.retry.log)
  if [ -z "$MV_TID" ]; then echo "$(date '+%H:%M:%S') [$NAME] MV-FAIL" >> "$LOG"; sleep 20; continue; fi
  tripo generate multiview-to-model "$MV_TID" --model tripo-p2 --json --yes --no-open --quiet > "tripo-batch/${NAME}.json" 2>>tripo-batch/${NAME}.retry.log
  if python3 -c "import json; assert json.load(open('tripo-batch/${NAME}.json'))['status']=='success'" 2>/dev/null; then
    GLB=$(python3 -c "import json; print(json.load(open('tripo-batch/${NAME}.json'))['model_file'])")
    cp "$GLB" "public/globe/assets/${NAME}.glb"
    cp "$(dirname "$GLB")/preview.png" "public/globe/assets/${NAME}.png" 2>/dev/null
    echo "$(date '+%H:%M:%S') [$NAME] OK" >> "$LOG"
  else
    echo "$(date '+%H:%M:%S') [$NAME] MODEL-FAIL" >> "$LOG"
  fi
  sleep 15
done
echo "$(date '+%H:%M:%S') RETRY-FERTIG" >> "$LOG"
