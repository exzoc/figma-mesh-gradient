# Exzoc Mesh Gradient Generator

A Figma plugin that generates modern, organic *energy* gradients — the soft luminous
blobs behind hero sections at Apple, Linear and Stripe — and drops them onto the
canvas as **native, editable Figma nodes** rather than flat images.

[![License: MIT](https://img.shields.io/badge/License-MIT-F0047F.svg)](LICENSE)
![Figma plugin](https://img.shields.io/badge/Figma-plugin-1FC8FF.svg)
![No network access](https://img.shields.io/badge/network-offline-2E7BFF.svg)

![Cover](promo/cover.png)

> 🇷🇺 [Русская версия README](README.ru.md)

## How generation works

Instead of smearing noise into "clouds", the plugin composes like a designer would:

1. **Shape** — builds simple primitives: capsule, ellipse, circle, rounded
   rectangle, organic blob, ribbon, bean.
2. **Composition** — arranges them by weighted archetypes (`single` / `spectrum` /
   `stack` / `duo` / `orbit` / `scatter`): rotation, overlap, scale, opacity.
   Everything clusters near the centre with air around it.
3. **Turbulence** — before any blur, each contour is displaced by a seeded FBM
   simplex noise field (the equivalent of After Effects' *Turbulent Displace*).
   Perfect geometry becomes a living organic form.
4. **Bloom** — the composition is composited three times at different blur radii
   (wide halo → mid spread → luminous body). Stacked bloom reads as light, where
   a single flat Gaussian reads as a smudge.

The order matters: deform *before* blurring, never after.

One `RenderSpec` drives both the live Canvas2D preview and the final output, so
what you see is what lands in Figma.

## Native Figma output

**Add to Figma** creates real nodes — no rasterisation:

```
Frame (transparent, no clip)
 ├ Frame "halo"    [Layer Blur ×2.4, opacity 0.26]
 ├ Frame "spread"  [Layer Blur ×1.3, opacity 0.72]
 └ Frame "body"    [Layer Blur ×1.0, opacity 1.00]
      └ Rectangle / Ellipse / Vector with LINEAR gradient fills
```

Each glow layer holds the same shape set at a different blur radius — that is the
bloom. The frame background is transparent and unclipped, so the glow bleeds
naturally over whatever surface you place it on.

Because the result is native geometry it stays fully editable, and Figma can
export it as SVG (**SVG** button). **PNG** is rendered in the plugin UI on
transparent alpha and downloaded directly.

## Palette

Built around the signature pink `#F0047F`. Harmonious colours are drawn from a
hue-ordered ring (lime · cyan · electric blue · violet · **pink** · coral ·
orange · peach), so any contiguous arc blends cleanly. 2–4 colours are preferred
over busy sets, and duotone shows up often.

Curated presets: Signature, Punch, Neon, Sunset, Electric, Spectrum, Candy,
Aurora — plus an endless generator (**Generate**).

## Features

| | |
|---|---|
| **Randomize** (`R`) | A whole new composition in one keypress |
| **Previous / Next** (`←` / `→`) | Full undo/redo history — you can't lose a good one |
| **Favorites** (★) | Save compositions with thumbnails, persisted across sessions |
| **Seed** | Displayed as hex, with **Copy** / **Paste** for reproducibility |
| **Locks** | Composition / Colors / Shapes / Position — randomize respects what's locked |

Controls: **Palette**, **Color Count**, **Shape Style** (Auto / Single / Spectrum /
Stack / Duo / Orbit / Scatter), **Blur**, **Intensity**, **Size**, **Cluster**
(0% spread out → 100% packed into a single energy object, without resizing
shapes), **Turbulence** + **Turb. scale**, **Grain**.

Export: **PNG** · **SVG** · **Add to Figma**.

## Screenshots

| Single | Spectrum |
|---|---|
| ![Single](promo/screenshot-1-single.png) | ![Spectrum](promo/screenshot-2-spectrum.png) |

| Duo | Orbit |
|---|---|
| ![Duo](promo/screenshot-3-duo.png) | ![Orbit](promo/screenshot-4-orbit.png) |

The plugin UI:

![Plugin UI](promo/plugin-ui.png)

## Install

```bash
git clone https://github.com/<your-account>/figma-mesh-gradient.git
cd figma-mesh-gradient
npm install
npm run build      # -> dist/code.js, dist/ui.html
```

Then in Figma: **Plugins → Development → Import plugin from manifest…** and pick
`manifest.json`. Run it via **Plugins → Development → Exzoc Mesh Gradient Generator**.

`dist/` is generated and not checked in, so the build step is required after cloning.

## Development

```bash
npm run watch        # rebuild on change
npm run screenshots  # regenerate promo/ assets via Playwright
npx tsc --noEmit     # type-check
```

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

The plugin runs fully offline — `networkAccess` is set to `none` in the manifest.

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| `R` | New random composition |
| `←` / `→` | Previous / next generation |
| `Enter` | Add to Figma |

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Nikita Kornilov
