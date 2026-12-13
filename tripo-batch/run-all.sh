#!/bin/bash
cd /home/chris/.openclaw/.openclaw/workspace/wwfp-website
STYLE="Alice in Wonderland and Lord of the Rings mixed fantasy style, pastel storybook colors with epic scale, overgrown with moss and flowers, soft dreamy lighting, clean single object centered on plain white background, fully visible from all sides, no flat back, game-ready 3D model"
while read -r name prompt; do
  ./tripo-batch/gen-asset.sh "$name" "$prompt $STYLE" &
  # max 4 parallel
  while [ $(jobs -r | wc -l) -ge 4 ]; do wait -n; done
done <<'LIST'
hobbit a hobbit home carved into a round green hill with big round wooden door and glowing warm windows and a small flower garden
farm a cozy rural farmstead with wooden barn thatched roof cottage haystacks small orchard and a stone well
brennerei an elegant small distillery with copper stills wooden barrels stone facade and warm glowing windows
haus a whimsical cottage with steep crooked roof oversized round windows chimney and a mushroom garden
baum a grand old magical tree with wide spreading branches mossy trunk and soft glowing pastel leaves
wald a dense cluster of whimsical fantasy trees with pastel pink and lavender foliage and glowing mushrooms at the base
bruecke an arched stone bridge over a small stream covered in moss with a few fairy lights
brunnen a decorative village fountain with stone basin carved with vines and pastel flower accents
pfad a winding cobblestone garden path with small colorful flowers along the edges
lade a charming small shop front with striped awning wooden sign and a display window full of goods
jenny a friendly young woman character in casual cozy outfit standing pose friendly warm smile storybook pastel style full body
hase a white rabbit character standing upright holding a small pocket watch with pastel accessories
LIST
wait
echo "ALLE-FERTIG" >> tripo-batch/run-all.log
