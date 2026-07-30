# Contributing

Thanks for your interest in the project. Issues and pull requests are welcome.

## Getting started

```bash
npm install
npm run build     # -> dist/code.js, dist/ui.html
npm run watch     # rebuild on change while developing
```

Load the plugin in Figma via **Plugins → Development → Import plugin from
manifest…** and select `manifest.json`. After each rebuild, re-run the plugin in
Figma to pick up the changes.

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
