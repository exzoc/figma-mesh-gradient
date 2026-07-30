# Exzoc Mesh Gradient Generator

A Figma plugin that generates modern, organic *energy* gradients — the soft luminous
blobs behind hero sections at Apple, Linear and Stripe — and drops them onto the
canvas as **native, editable Figma nodes** rather than flat images.

[![License: MIT](https://img.shields.io/badge/License-MIT-F0047F.svg)](LICENSE)
![Figma plugin](https://img.shields.io/badge/Figma-plugin-1FC8FF.svg)
![No network access](https://img.shields.io/badge/network-offline-2E7BFF.svg)

![Cover](promo/cover.png)

### → [Install from Figma Community](https://www.figma.com/community/plugin/1664227095767982495)

Runs fully offline — the manifest declares `networkAccess: none`, so nothing you
generate ever leaves your machine.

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

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| `R` | New random composition |
| `←` / `→` | Previous / next generation |
| `Enter` | Add to Figma |

## Contributing

Issues and pull requests are welcome. Build instructions, the project layout and
the development harnesses are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Nikita Kornilov
