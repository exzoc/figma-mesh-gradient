# Contributing

Thanks for your interest in the project. Issues and pull requests are welcome.

Regular users don't need any of this — the plugin is installed from
[Figma Community](https://www.figma.com/community/plugin/1664227095767982495).
This file is for running it from source.

## Getting started

```bash
git clone https://github.com/exzoc/figma-mesh-gradient.git
cd figma-mesh-gradient
npm install
npm run build     # -> dist/code.js, dist/ui.html
npm run watch     # rebuild on change while developing
```

`dist/` is generated and not checked in, so the build step is required after
cloning.

Load the plugin in Figma via **Plugins → Development → Import plugin from
manifest…** and select `manifest.json`. Run it from **Plugins → Development →
Exzoc Mesh Gradient Generator**. After each rebuild, re-run the plugin in Figma
to pick up the changes.

## Project layout

```
manifest.json          — plugin manifest (main: dist/code.js, ui: dist/ui.html)
build.mjs              — esbuild: bundles code.ts and inlines the UI bundle into ui.html
scripts/screenshots.mjs— headless Playwright renderer for promo/ assets
src/
  code.ts              — plugin main thread: native nodes, layer blur, SVG export
  shared/
    types.ts           — shared types (GradientState, ShapeDef, RenderSpec, messages)
    glow.ts            — bloom layer table, shared by preview and native output
  ui/
    main.ts            — orchestrator: state, history, favorites, export
    state.ts           — defaults + deterministic regeneration from a seed
    shapes.ts          — shape dictionary + weighted archetypes (lock-aware)
    spec.ts            — state -> RenderSpec (geometry, cluster, turbulence, blur)
    outline.ts         — contour samplers + resampling + bezier smoothing
    noise.ts           — seeded simplex + FBM (turbulent displacement)
    renderer.ts        — Canvas2D preview (composition -> bloom -> grain)
    palettes.ts        — signature palette + harmonious generator
    history.ts         — undo/redo stack + favorites (localStorage)
    controls.ts        — control panel construction and sync
    rng.ts             — deterministic PRNG (mulberry32)
    index.html         — UI shell (placeholder /*__UI_JS__*/)
  gallery/             — dev harnesses: contact-sheet gallery and single-shot renderer
```

## Development harnesses

You don't need Figma open to iterate on the generator itself:

- `dist/gallery.html` — contact sheet of many generations at once, useful for
  judging composition quality across seeds.
- `dist/shot.html` — single full-window render driven by `window.renderShot(cfg)`;
  this is what `scripts/screenshots.mjs` uses.

```bash
npm run screenshots   # regenerate promo/ assets headlessly via Playwright
```

## Before opening a pull request

```bash
npx tsc --noEmit      # must pass with no errors
npm run build         # must succeed
```

- Keep the preview and the native Figma output in sync. Both are driven by the
  same `RenderSpec`, and shared constants live in `src/shared/` — if you change
  how glow is composited, change it there so both paths stay identical.
- Generation must stay deterministic: the same seed and state must always
  produce the same composition. Route all randomness through `src/ui/rng.ts`.
- No network access. The manifest declares `networkAccess: none` and the plugin
  must keep working fully offline.
- Match the surrounding code style: TypeScript with explicit types on exported
  functions, small focused modules, no `console.log` left behind.

## Commit messages

Conventional commits:

```
feat: add radial gradient fills
fix: correct vector placement under rotation
docs: document the bloom layer table
refactor: extract outline resampling
```

Types in use: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`.

## Reporting bugs

Please include:

- what you did, what you expected, what happened instead;
- the **seed** (copy it with the Copy button next to the seed) and the relevant
  slider values — that makes the composition reproducible;
- your Figma version and OS;
- a screenshot if the issue is visual.

## License

By contributing you agree that your contributions are licensed under the
[MIT License](LICENSE).
