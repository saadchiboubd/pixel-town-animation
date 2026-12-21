# Pixel Town Animation

Pixel Town Animation is a fictional 2D cartoon town animation project: a playful experiment building a hand-drawn style town scene — clock tower, bakery, train station, market square, and park — and rendering short animated sequences from code. The town, places, and characters are invented placeholders.

## Features

- Layered 2D scenes with parallax backgrounds and simple character placeholders
- Day, sunset, and night color palettes
- Looping ambient motion: clouds, blinking windows, a rotating clock hand, passing birds
- Chunked rendering so long sequences can be split into smaller pieces

## Folder structure

```text
.
|-- .github/workflows/   # Render workflow definitions
|-- assets/              # Placeholder art and palette notes
|-- docs/                # Rendering pipeline notes
|-- src/                 # Scene code placeholders
|-- web/                 # Browser scene prototype
|-- CHANGELOG.md
|-- README.md
|-- render.mjs
`-- render_chunk.sh      # Renders one chunk of a sequence
```

## How rendering works

Rendering uses GitHub Actions. A manually started workflow uses a matrix strategy to split one sequence into 20 parallel chunks. Each job checks out the repository, sets up Node.js, installs ffmpeg, runs `render_chunk.sh` with its chunk index, and uploads its output as an artifact. The workflow only runs when started manually from the Actions tab; pushing changes does not start a render.

## Roadmap

- [ ] Placeholder scenes for the market square and train station
- [ ] Camera pan across the town
- [ ] Sunset and night palette variants
- [ ] Assemble rendered chunks into a preview video

## Status

Early placeholder stage.
