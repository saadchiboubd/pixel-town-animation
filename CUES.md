# Ep13 — Race to 300 before New Year (phase 1, pre-render)
Real state verified 2026-12-28: 267 residents, latest #279 lmyajfwl, next #280, need 33 to reach 300 before 1 Jan. Honest stakes: tower opening delayed if not reached; nothing deleted/lost.
Script: script.txt (fusha, diacritics, simple TTS words). First line = 3-days hook (lands <3s), then brief 0→267.
Voice: Enzo via Google AI Studio ONLY (never Fish) — parent browser task, paste script.txt EXACTLY, save voice_ep13_enzo.wav here, ffprobe duration, set TOTAL = ceil((dur+0.5)*30). Estimated ~38-42s.
Music: reuse ep11/12 approved real Pixabay happy track (city-episode12-kit/music_real_happy.mp3) at 0.08 under voice (ep12 was 0.14; audience said music too high).
Design: 1080x1920 30fps. Drone-like continuous camera, varied scenes continuing previous, few HUD cards, faces clean, no door crossing (tower stays locked), no spawn/clipping.
Scenes: 1 hook tower+chains+267/300+3-days badge | 2 city 0→267 fountain/houses | 3 counter + empty plots #280..#300, need 33 | 4 tower close locked chains/padlock, sign برج السكان | 5 CONDITIONAL ghost preview only (إذا وصلنا إلى 300...) fireworks + blank names plaque for 33 new | 6 finale CTA تابعنا واكتب اسمك / قد تكون الساكن رقم 300.
Stills: contact_sheet_ep13.jpg (6 tiles, preview composition). QA: counter readable phone-size, chains+padlock clear, tower sign readable, faces clean, people countable per tile (7/9/5/8/6/9), fireworks only in conditional ghost tile, no cropped HUD text.
NOT rendered, NOT published. Awaiting Saad stills approval + Enzo voice before render phase.

## Engine phase (real Three.js, forked ep12)
Voice: voice_ep13_enzo.wav 44.15s verified ffprobe. TOTAL=1340 frames (44.67s), internal 1800, renderFrame maps f*1800/1340.
Ext cues: 0-201 hook tower+chains+3-days+267/300 | 201-424 city 0->267 fountain/houses | 424-670 need 33, empty plots wings, counter | 670-871 tower close chains/padlock/sign برج السكان, crowd 9 | 871-1117 CONDITIONAL ghost fireworks, chains fade, blank 33-line names plaque | 1117-1340 finale pullback CTA resident 300, chains back full (still locked).
Music assembly: reuse ../city-episode12-kit/music_real_happy.mp3 at 0.08 under Enzo.
Stills: stills_engine_ep13_v2/ f0100,f0402,f0581,f0759,f1005,f1296 (1080x1920), contact_sheet_ep13_engine.jpg (3x2, 540x960 tiles).
QA v2: counter/progress readable, sign readable, chains+padlock clear, faces clean, crowd 9 countable need/tower/finale, fireworks only ghost tile, plaque title+blank lines visible, no cropped HUD. Fixed from v1: camera pulled back (tower top/crowd/fireworks in frame), chains shortened to tower face.
NOT full-rendered, NOT published. Awaiting Saad stills approval before GitHub render.
Stills v3 (framing fix): CAMKEYS 720/900/1080 pulled back + look raised to y22 + look x4-5 in web/story.js. stills_engine_ep13_v3/ same 6 frames, contact_sheet_ep13_engine_v3.jpg. QA: tile3 tower top+sign fully below HUD, plaque complete, crowd 9; tile4 tower top+sign+plaque complete, crowd 9; bounds f450/f650/f850 checked no crop; other tiles unchanged/pass. NOT rendered/published.
