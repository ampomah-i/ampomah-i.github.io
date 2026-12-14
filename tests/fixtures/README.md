# Task 7 fixtures

These assets are generated test inputs, not research footage or results.
`astro.config.mjs` injects their routes only into `tests/fixtures/dist`.
The normal build never imports this config or copies these assets.

`tiny.mp4` is a silent, 160 by 90, 15 fps, 1.2-second H.264 animation, generated
with system FFmpeg. Reproduce it from the repository root:

```sh
ffmpeg -hide_banner -loglevel error -f lavfi \
  -i 'color=c=0x262626:s=160x90:r=15:d=1.2' \
  -vf 'drawbox=x=20:y=25:w=30:h=30:color=0xa88bfa:t=fill,rotate=0.2*sin(2*PI*t):fillcolor=0x262626' \
  -an -c:v libx264 -pix_fmt yuv420p -movflags +faststart \
  -y tests/fixtures/tiny.mp4
```

`poster.svg` draws its first frame. The fixture descriptions are alternative
text for the generated square; they do not claim a robot demonstration.

`graph-80.yaml` starts with the 33-node public graph. For each subsequent
index i, it adds a synthetic node linked to the previous node and the node
at `(i * 7) % 33`. Kinds cycle through topic, project, paper, skill and class.
Existing node labels, destinations and relationships stay intact. It is a
connected load fixture, not an editorial proposal.

Run `npx playwright test tests/perf.spec.ts` after a production build to save
five-second frame samples to `test-results/frames-*.json`. The default test
configuration runs one browser worker and disables tracing for frame tests.
The median uses the middle sample (mean of the middle two for even counts);
the 95th percentile uses nearest rank. The maximum includes every interval
in the window. The warmup precedes that window and is not included.
