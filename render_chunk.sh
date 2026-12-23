#!/usr/bin/env bash
# Episode 6 contest: 1350 frames @30fps (45s, voice 42.72s), 20 chunks (last chunk short). $2 ignored.
set -euo pipefail
PART=$1; TOTAL_CHUNKS=20; TOTAL_FRAMES=3645
case "${GITHUB_REF:-}" in refs/heads/output*) echo "output branch, skipping"; mkdir -p out; echo skip > out/skip.txt; exit 0;; esac
mkdir -p out
PER=$(( (TOTAL_FRAMES + TOTAL_CHUNKS - 1) / TOTAL_CHUNKS ))
A=$(( PART * PER )); B=$(( A + PER - 1 ))
[ $B -ge $TOTAL_FRAMES ] && B=$(( TOTAL_FRAMES - 1 ))
COUNT=$(( B - A + 1 ))
echo "chunk $PART frames $A-$B"
node --version; nproc
npm install --no-audit --no-fund playwright@1.66.0
npx playwright install --with-deps chromium
mkdir -p frames
node render.mjs frames "$A-$B"
for f in $(seq $A $B); do
  p=$(printf "frames/f%04d.jpg" $f)
  if [ ! -s "$p" ] || [ "$(stat -c%s "$p")" -lt 50000 ]; then echo "retry black/missing $f"; rm -f "$p"; node render.mjs frames "$f"; fi
  [ "$(stat -c%s "$p")" -ge 50000 ] || { echo "STILL BLACK $f"; exit 1; }
done
ffmpeg -v error -y -framerate 30 -start_number $A -i frames/f%04d.jpg -frames:v $COUNT \
  -vf "scale=1080:1920:flags=lanczos" -c:v libx264 -preset medium -crf 12 -pix_fmt yuv420p \
  "out/chunk-$PART.mp4"
ffprobe -v error -show_entries format=duration,size -show_entries stream=width,height,r_frame_rate,nb_frames -of compact "out/chunk-$PART.mp4"
sha256sum "out/chunk-$PART.mp4" > out/sha256.txt
