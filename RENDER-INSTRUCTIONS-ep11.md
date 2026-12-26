# Ep11 render instructions (parent browser)
- Voice: voice_ep11.mp3 = 36.53s (2 wav concat: 17.41s + 19.12s, in order). TOTAL adjusted 1650 -> 1110 frames = 37.0s @30fps (0.47s tail).
- Pack: ep11-render-pack.zip (web/, render.mjs, render_chunk.sh TOTAL_FRAMES=1110, package.json, script/CUES/caption). 20 chunks x 56 frames (last 46).
- gh CLI: NOT logged in on this VM (`gh auth status`: not logged into any GitHub hosts) — generic subagent cannot upload. Parent: use cloud browser signed in as saadchiboubd, repo saadchiboubd/pixel-town-animation (public, fictional). NEVER Saadchibou.
- Upload: replace repo contents with pack contents (keep workflow .github/workflows that calls render_chunk.sh $PART matrix 0-19), commit, trigger workflow_dispatch / push.
- Verify run queued->running via hard reload/API, 20/20 chunk artifacts, download chunk-0..19.mp4, delete artifacts after.
- Assemble (direct concat, no re-encode video): concat chunks in order, mux voice_ep11.mp3 + music_full_ep11.mp3 at 0.14 volume, loudnorm I=-14, AAC 128k, -t 37.0, faststart. Output city-episode11-final.mp4 1080x1920 30fps.
- QA before showing Saad: contact sheet sampled frames (hook contest first 3s, restaurant sign readable not cropped, no hospital/red cross, workers visible, interior readable, finale aerial), count frames/duration, fix segment only if defect. No publish without exact-final approval; state exact upload copy/bitrate before publishing.
