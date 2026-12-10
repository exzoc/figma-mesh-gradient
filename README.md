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

## Palette library

28 curated palettes in seven groups. The signature magenta family (`#F0047F`)
comes first and stays first — it is the house identity — followed by Warm, Cool,
Vivid, Soft, Refined and Harmony.

Every entry is chosen to work *in a gradient*, which is a stricter test than
looking good side by side: a gradient renders every intermediate mix too, and
two colours from opposite sides of the wheel can look fine as swatches and turn
to mud halfway between. Those pairings are absent on purpose.

There is also an endless generator (**Generate**), which takes a contiguous arc
of a hue-ordered ring so the result always blends cleanly. 2–4 colours are
preferred over busy sets, and duotone shows up often.

## Features

| | |
|---|---|
| **Randomize** (`R`) | A whole new composition in one keypress |
| **Surprise me** (`S`) | A new shape style, palette, seed and look all at once |
| **Previous / Next** (`←` / `→`) | Full undo/redo history — you can't lose a good one |
| **Favorites** (★) | Save compositions with thumbnails, persisted across sessions |
| **Seed chip** | Hex seed in the header: click to copy, shift-click to paste |
| **Keep on randomize** | Composition / Colors / Shapes / Position — randomize respects what's kept |

Controls: **Background** — the white/black switch in the header (white exports
transparent, black is kept; switching cross-fades). **Composition** — diagram
tiles for Auto / Single / Spectrum / Stack / Duo / Orbit / Scatter.
**Palette** — 93 palettes, one row per colour family: three rows of the
signature magenta (mono, with warm accents, with cool accents), then red,
orange, green, teal, blue, violet, spectrum, soft and mono — plus **Colors**
(2–4). Sliders: **Blur**, **Size**, **Spread**, **Rotate**; **More** holds **Intensity**, **Saturation**, **Warp** and **Scale**. Sliders hold
the drag wherever the cursor goes; double-click resets, arrow keys nudge.

The default size is 1080 × 1350 (Instagram 4:5). **Randomize** and **Surprise**
keep the background you chose and draw palettes from the whole library,
weighted toward the signature magenta, skipping sets that would vanish into it.

Export: **PNG** · **SVG** · **Add to Figma**.

## Screenshots

| Stack · Aurora | Duo · Electric |
|---|---|
| ![Stack · O! Brand on black](promo/screenshot-1-stack-black.png) | ![Duo · Magenta Violet](promo/screenshot-2-duo.png) |

| Scatter · Signature | Stack · Magenta Neon |
|---|---|
| ![Scatter · Magenta Gold on black](promo/screenshot-3-scatter-black.png) | ![Orbit · Ocean Magenta](promo/screenshot-4-orbit.png) |

![Instagram post 4:5 · Magenta Neon](promo/screenshot-5-post-4x5.png)

The plugin UI:

![Plugin UI](promo/plugin-ui.png)

## Keyboard shortcuts

| Key | Action |
|-----|--------|
| `R` | New random composition |
| `S` | Surprise me |
| `←` / `→` | Previous / next generation |
| `Enter` | Add to Figma |

## Contributing

Issues and pull requests are welcome. Build instructions, the project layout and
the development harnesses are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Nikita Kornilov
