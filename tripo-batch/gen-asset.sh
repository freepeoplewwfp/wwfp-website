#!/bin/bash
NAME="$1"; PROMPT="$2"
LOG="tripo-batch/${NAME}.log"
> "$LOG"
IMG=$(tripo generate text-to-image "$PROMPT" --json --yes --no-open --quiet 2>>"$LOG")
IMG_TID=$(printf '%s' "$IMG" | python3 -c "import json,sys; print(json.load(sys.stdin)['task_id'])" 2>>"$LOG") || { echo "IMG_TID_FAIL $IMG" >> "$LOG"; echo "EXIT:1" >> "$LOG"; exit 1; }
MV=$(tripo generate image-to-multiview "$IMG_TID" --json --yes --no-open --quiet 2>>"$LOG")
MV_TID=$(printf '%s' "$MV" | python3 -c "import json,sys; print(json.load(sys.stdin)['task_id'])" 2>>"$LOG") || { echo "MV_TID_FAIL $MV" >> "$LOG"; echo "EXIT:1" >> "$LOG"; exit 1; }
tripo generate multiview-to-model "$MV_TID" --model tripo-p2 --json --yes --no-open --quiet 2>>"$LOG" > "tripo-batch/${NAME}.json"
echo "EXIT:$?" >> "$LOG"
