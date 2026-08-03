// Inline SVG icon set.
//
// Emoji were replaced by these: emoji render differently per OS, carry their own
// colour, and cannot inherit the active/disabled states the panel needs.
//
// Two families:
//   ACTION_ICONS      — 16x16 line glyphs on a 24-unit grid (stroke: currentColor)
//   COMPOSITION_ICONS — 24x16 frame diagrams, one per shape style, so the picker
//                       shows what a style *does* instead of naming it.

const s = (body: string, view = '0 0 24 24'): string =>
  `<svg viewBox="${view}" fill="none" stroke="currentColor" stroke-width="1.7"` +
  ` stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const f = (body: string, view = '0 0 24 16'): string =>
  `<svg viewBox="${view}" fill="currentColor" aria-hidden="true">${body}</svg>`;

export type ActionIcon =
  | 'dice' | 'sparkle' | 'undo' | 'redo' | 'star' | 'star-filled'
  | 'chevron' | 'download' | 'plus' | 'seed' | 'reset'
  | 'lock-composition' | 'lock-colors' | 'lock-shapes' | 'lock-position';

export const ACTION_ICONS: Record<ActionIcon, string> = {
  dice: s(
    '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/>' +
    '<circle cx="8.4" cy="8.4" r="1.5" fill="currentColor" stroke="none"/>' +
    '<circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>' +
    '<circle cx="15.6" cy="15.6" r="1.5" fill="currentColor" stroke="none"/>',
  ),
  sparkle: s(
    '<path d="M12 3.5l1.7 4.6L18.5 10l-4.8 1.9L12 16.5l-1.7-4.6L5.5 10l4.8-1.9z"/>' +
    '<path d="M18.5 16.5l.7 1.9 2 .8-2 .8-.7 1.9-.7-1.9-2-.8 2-.8z"/>',
  ),
  undo: s('<path d="M4 9h9.5a5 5 0 010 10H8"/><path d="M7.5 5.5L4 9l3.5 3.5"/>'),
  redo: s('<path d="M20 9h-9.5a5 5 0 000 10H16"/><path d="M16.5 5.5L20 9l-3.5 3.5"/>'),
  star: s('<path d="M12 4l2.5 5.2 5.5.8-4 3.9 1 5.6-5-2.8-5 2.8 1-5.6-4-3.9 5.5-.8z"/>'),
  'star-filled': s(
    '<path d="M12 4l2.5 5.2 5.5.8-4 3.9 1 5.6-5-2.8-5 2.8 1-5.6-4-3.9 5.5-.8z" fill="currentColor"/>',
  ),
  chevron: s('<path d="M6.5 9.5L12 15l5.5-5.5"/>'),
  download: s('<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M4.5 19.5h15"/>'),
  plus: s('<path d="M12 5v14"/><path d="M5 12h14"/>'),
  seed: s('<path d="M7 7h.01"/><circle cx="12" cy="12" r="8"/><path d="M12 8.5v7M8.5 12h7"/>'),
  reset: s('<path d="M4.5 12a7.5 7.5 0 1113 5.2"/><path d="M4.5 7v5h5"/>'),
  'lock-composition': s(
    '<rect x="4" y="4" width="7.5" height="7.5" rx="1.6"/>' +
    '<rect x="12.5" y="12.5" width="7.5" height="7.5" rx="1.6"/>' +
    '<rect x="12.5" y="4" width="7.5" height="7.5" rx="1.6" opacity=".45"/>',
  ),
  'lock-colors': s(
    '<circle cx="9.5" cy="9.5" r="5"/><circle cx="15" cy="14.5" r="5" opacity=".5"/>',
  ),
  'lock-shapes': s('<ellipse cx="12" cy="12" rx="8" ry="5.2"/>'),
  'lock-position': s(
    '<path d="M12 4v16M4 12h16"/><path d="M12 4l-2 2.4M12 4l2 2.4M12 20l-2-2.4M12 20l2-2.4"/>',
  ),
};

/**
 * One diagram per shape style, drawn in a 24x16 frame so the row reads as a
 * strip of thumbnails. Fill-only (no strokes) to stay legible at 20px.
 */
export const COMPOSITION_ICONS: Record<string, string> = {
  auto: f(
    '<rect x="1" y="1" width="22" height="14" rx="3" fill="none" stroke="currentColor"' +
    ' stroke-width="1.3" stroke-dasharray="3 2.4" opacity=".85"/>' +
    '<path d="M12 4.2l1.1 2.7L15.8 8l-2.7 1.1L12 11.8l-1.1-2.7L8.2 8l2.7-1.1z"/>',
  ),
  single: f('<rect x="4" y="3.5" width="16" height="9" rx="4.5"/>'),
  spectrum: f('<rect x="1.5" y="5" width="21" height="6" rx="3"/>'),
  stack: f(
    '<rect x="3" y="2" width="13" height="3.4" rx="1.7" opacity=".55"/>' +
    '<rect x="5.5" y="6.3" width="13" height="3.4" rx="1.7" opacity=".8"/>' +
    '<rect x="8" y="10.6" width="13" height="3.4" rx="1.7"/>',
  ),
  duo: f('<circle cx="8.5" cy="8" r="5.2"/><circle cx="16.5" cy="8" r="4" opacity=".6"/>'),
  orbit: f(
    '<circle cx="11" cy="8" r="5.6"/>' +
    '<circle cx="19.2" cy="4.4" r="2.1" opacity=".65"/>' +
    '<circle cx="18.6" cy="11.6" r="1.5" opacity=".5"/>',
  ),
  scatter: f(
    '<circle cx="6" cy="5" r="3.1"/>' +
    '<circle cx="16.5" cy="4.4" r="2.3" opacity=".7"/>' +
    '<circle cx="11.5" cy="11" r="2.7" opacity=".85"/>' +
    '<circle cx="19.5" cy="10.5" r="1.8" opacity=".55"/>',
  ),
};

export function actionIcon(name: ActionIcon): string {
  return ACTION_ICONS[name];
}

export function compositionIcon(id: string): string {
  return COMPOSITION_ICONS[id] ?? COMPOSITION_ICONS.auto;
}
