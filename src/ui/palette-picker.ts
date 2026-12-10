// Palette picker: the whole library, one row per family, no headings.
//
// A gradient swatch is its own label, so the rows need none; the palette's
// name shows in the section header on hover. Families stay on their own rows
// so the eye can still scan "the magentas", "the warm ones" at a glance.

import { PALETTES, PALETTE_GROUPS, type Palette } from './palettes';

export class PalettePicker {
  private tiles: HTMLElement[] = [];
  private nameLabel: HTMLElement;
  private activeName = '';

  constructor(
    private root: HTMLElement,
    nameLabel: HTMLElement,
    private onPick: (id: string) => void,
  ) {
    this.nameLabel = nameLabel;
    for (const group of PALETTE_GROUPS) {
      const row = el('div', 'swatch-row');
      for (const p of PALETTES.filter((p) => p.group === group)) row.appendChild(this.tile(p));
      if (row.childElementCount) this.root.appendChild(row);
    }
  }

  /** A swatch tile; the palette's name is announced in the header on hover. */
  private tile(p: Palette): HTMLElement {
    const t = el('button', 'swatch');
    t.setAttribute('type', 'button');
    t.dataset.id = p.id;
    t.title = `${p.name} — ${p.colors.join(' ')}`;
    t.setAttribute('aria-label', p.name);
    t.style.background = `linear-gradient(100deg, ${p.colors.join(', ')})`;
    t.addEventListener('click', () => this.onPick(p.id));
    t.addEventListener('mouseenter', () => { this.nameLabel.textContent = p.name; });
    t.addEventListener('mouseleave', () => { this.nameLabel.textContent = this.activeName; });
    t.addEventListener('focus', () => { this.nameLabel.textContent = p.name; });
    t.addEventListener('blur', () => { this.nameLabel.textContent = this.activeName; });
    this.tiles.push(t);
    return t;
  }

  /** Highlight the active palette; the header shows its name. */
  sync(activeId: string, activeName: string): void {
    this.activeName = activeName;
    this.nameLabel.textContent = activeName;
    for (const t of this.tiles) t.classList.toggle('active', t.dataset.id === activeId);
  }
}

function el(tag: string, className: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
