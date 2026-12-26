#!/bin/bash
# Full render: .OUT=file.mp4 ./build.sh  (three parallel segments, then soundtrack and mux)
set -e; cd "$(dirname "$0")"; [ -d node_modules ] || npm i; node node_modules/esbuild/install.js; npm run -s build; T=$(mktemp -d); P=()
for r in "0 300" "300 590" "590 99999"; do set -- $r; node render.js --seg $1 $2 $T/$(printf %05d $1).mp4 .75 & P+=($!); done
OUT="${OUT:-../videos/sunken-court-01.mp4}"; for p in "${P[@]}"; do wait $p; done
node render.js --meta $T/m.json; python3 audio.py $T/m.json $T/a.wav; for f in $T/0*.mp4; do echo "file '$f'"; done > $T/l
ffmpeg -y -v error -f concat -safe 0 -i $T/l -i $T/a.wav -c:v libx264 -preset fast -crf 22 -maxrate 14M -bufsize 20M -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"; rm -r $T; echo done
