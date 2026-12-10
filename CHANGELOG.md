# Changelog

## 2.0

**Background switch.** A white / black toggle sits in the header, next to the
plugin name. Switching cross-fades the preview. White exports transparent,
black is kept in PNG and in Figma. Randomize and Surprise keep the background
you picked.

**93 palettes, one row per colour family.** The first three rows are the
signature magenta: near-monochrome, magenta with warm accents (orange, coral,
gold) and magenta with cool accents (blue, violet, cyan). Then red, orange,
green, teal, blue, violet, spectrum, soft and mono. Randomize leans toward the
magenta rows and skips palettes that would disappear into the background.

**New sliders.** Rotate turns the whole composition. Saturation (under More)
goes from muted to full and defaults to full. Grain and the Look presets are
gone: the defaults are the old Balanced look.

**Sliders that hold the drag.** Rebuilt from scratch: the drag no longer stops
when the cursor leaves the track. Double-click resets a slider, arrow keys
nudge it (Shift for bigger steps).

**Instagram size by default.** New gradients start at 1080 × 1350 (4:5).

**Faster preview.** About 40% less time per update: blur runs at half
resolution, canvases are reused, favourite thumbnails redraw only when the list
changes.
