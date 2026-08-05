// Palette picker: a one-row strip of the signature palettes, plus a disclosure
// that reveals the full grouped library.
//
// The previous version listed all 28 palettes as named rows inside their own
// 250px scroller — a scroll area nested in the panel's scroll area, and the
// single tallest block in the UI. Swatches carry the same information (a
// gradient *is* its own label), so the strip shows them as tiles and the name
// is surfaced on hover in the section header, where there is already room.

import { PALETTES, PALETTE_GROUPS, type Palette } from './palettes';

/** Palettes always visible without expanding — the house identity. */
const QUICK_GROUP = 'Signature';

export class PalettePicker {
  private tiles: HTMLElement[] = [];
  private drawer: HTMLElement;
  private toggle: HTMLElement;
  private nameLabel: HTMLElement;
  private activeName = '';
  private open = false;

  constructor(
    private root: HTMLElement,
    nameLabel: HTMLElement,
    private onPick: (id: string) => void,
  ) {
    this.nameLabel = nameLabel;

    const strip = el('div', 'swatch-grid');
    for (const p of PALETTES.filter((p) => p.group === QUICK_GROUP)) {
      strip.appendChild(this.tile(p));
    }

    this.toggle = el('button', 'btn btn-quiet disclosure-btn');
    this.toggle.setAttribute('type', 'button');
    this.toggle.innerHTML =
      `<span class="chev"></span><span>All palettes</span><span class="count">${PALETTES.length}</span>`;
    this.toggle.addEventListener('click', () => this.setOpen(!this.open));

    this.drawer = el('div', 'palette-drawer');
    const drawerInner = el('div', 'drawer-inner');
    for (const group of PALETTE_GROUPS) {
      const items = PALETTES.filter((p) => p.group === group && group !== QUICK_GROUP);
      if (!items.length) continue;
      drawerInner.appendChild(el('div', 'group-head', group));
      const grid = el('div', 'swatch-grid');
      for (const p of items) grid.appendChild(this.tile(p));
      drawerInner.appendChild(grid);
    }
    this.drawer.appendChild(drawerInner);

    this.root.appendChild(strip);
    this.root.appendChild(this.toggle);
    this.root.appendChild(this.drawer);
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

  private setOpen(open: boolean): void {
    this.open = open;
    this.drawer.classList.toggle('open', open);
    this.toggle.classList.toggle('open', open);
  }

  /** Highlight the active palette and, when it is hidden, reveal its group. */
  sync(activeId: string, activeName: string): void {
    this.activeName = activeName;
    this.nameLabel.textContent = activeName;
    let hiddenActive = false;
    for (const t of this.tiles) {
      const on = t.dataset.id === activeId;
      t.classList.toggle('active', on);
      if (on && this.drawer.contains(t)) hiddenActive = true;
    }
    if (hiddenActive && !this.open) this.setOpen(true);
  }
}

function el(tag: string, className: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
