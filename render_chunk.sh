#!/usr/bin/env bash
# ep10 full: 2370 frames / 79s @30fps, 20 chunks (119 each, last 109)
set -euo pipefail
PART=$1; TOTAL_CHUNKS=20; TOTAL_FRAMES=2370; START_FRAME=0
case "${GITHUB_REF:-}" in refs/heads/output*) echo skip; mkdir -p out; echo skip > out/skip.txt; exit 0;; esac
mkdir -p out
PER=$(( (TOTAL_FRAMES + TOTAL_CHUNKS - 1) / TOTAL_CHUNKS ))
A=$(( START_FRAME + PART * PER )); B=$(( A + PER - 1 ))
if [ "$B" -ge $(( START_FRAME + TOTAL_FRAMES )) ]; then B=$(( START_FRAME + TOTAL_FRAMES - 1 )); fi
COUNT=$(( B - A + 1 ))
echo "ep10 chunk $PART frames $A-$B"
npm install --no-audit --no-fund playwright@1.66.0
npx playwright install --with-deps chromium
mkdir -p frames
node render.mjs frames "$A-$B"
for f in $(seq $A $B); do
  p=$(printf "frames/f%04d.jpg" $f)
  if [ ! -s "$p" ] || [ "$(stat -c%s "$p")" -lt 50000 ]; then rm -f "$p"; node render.mjs frames "$f"; fi
  [ "$(stat -c%s "$p")" -ge 50000 ] || { echo "STILL BLACK $f"; exit 1; }
done
ffmpeg -v error -y -framerate 30 -start_number $A -i frames/f%04d.jpg -frames:v $COUNT -vf "scale=1080:1920:flags=lanczos" -c:v libx264 -preset medium -crf 12 -pix_fmt yuv420p "out/chunk-$PART.mp4"
ffprobe -v error -show_entries format=duration,size -of compact "out/chunk-$PART.mp4"
sha256sum "out/chunk-$PART.mp4" > out/sha256.txt
