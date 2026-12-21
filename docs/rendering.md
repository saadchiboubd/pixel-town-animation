# Rendering

Generic pipeline notes: a sequence is split into 20 chunks (0-19). The workflow is started manually; each matrix job sets up Node.js, installs ffmpeg, runs `render_chunk.sh` with its chunk index, and uploads `out/` as an artifact. Download chunks in order and assemble. Keep chunks independent and frame numbering consistent; render a short preview first.
