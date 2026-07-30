// Generation history (undo / redo / previous) and a favourites store.
//
// "Previous" is undo — the single most important guard against losing a good
// generation. Param tweaks use replace() so they don't spam the history; only
// full generations (randomize / palette / reroll) call commit().

const CAP = 60;

export class History<T> {
  private past: T[] = [];
  private future: T[] = [];
  private current: T;

  constructor(initial: T) {
    this.current = initial;
  }

  get(): T {
    return this.current;
  }

  /** Record a new generation; clears the redo stack. */
  commit(next: T): void {
    this.past.push(this.current);
    if (this.past.length > CAP) this.past.shift();
    this.current = next;
    this.future = [];
  }

  /** Update the current entry in place (no new history point). */
  replace(next: T): void {
    this.current = next;
  }

  canUndo(): boolean {
    return this.past.length > 0;
  }

  canRedo(): boolean {
    return this.future.length > 0;
  }

  undo(): T {
    if (!this.past.length) return this.current;
    this.future.push(this.current);
    this.current = this.past.pop() as T;
    return this.current;
  }

  redo(): T {
    if (!this.future.length) return this.current;
    this.past.push(this.current);
    this.current = this.future.pop() as T;
    return this.current;
  }
}

// ---------- favourites (persisted in the iframe's localStorage) ----------

const FAV_KEY = 'exzoc-mesh.favorites.v3';

export class Favorites<T> {
  private items: T[] = [];

  constructor() {
    this.load();
  }

  all(): T[] {
    return this.items.slice();
  }

  add(item: T): void {
    this.items.unshift(item);
    if (this.items.length > 24) this.items.pop();
    this.save();
  }

  removeAt(index: number): void {
    this.items.splice(index, 1);
    this.save();
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(FAV_KEY);
      if (raw) this.items = JSON.parse(raw);
    } catch {
      this.items = [];
    }
  }

  private save(): void {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(this.items));
    } catch {
      /* storage unavailable — favourites stay in-memory for the session */
    }
  }
}
