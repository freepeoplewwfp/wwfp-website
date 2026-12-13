#!/bin/bash
while systemctl --user is-active --quiet tripo-retry; do sleep 20; done
sleep 30
/bin/bash /home/chris/.openclaw/.openclaw/workspace/wwfp-website/tripo-batch/regions.sh
