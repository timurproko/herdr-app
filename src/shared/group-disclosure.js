// Revisioned client-local disclosure, separate from feature facts and frame snapshots.
export const DISCLOSURE_KEY = 'custom.git.repositories.disclosure';
export const LEGACY_FOLDS_KEY = 'custom.git.task-repositories.folded';
const canonical = value => typeof value === 'string' ? value.trim().toLowerCase() : '';

export class GroupDisclosure {
  constructor(storage = globalThis.localStorage, {key, legacyKey = null, normalize = value => typeof value === 'string' ? value : ''} = {}) {
    this.storage = storage;
    this.key = key;
    this.legacyKey = legacyKey;
    this.normalize = normalize;
    this.collapsed = false;
    this.revision = 0;
    this.exceptions = new Set();
    this.sync();
  }

  values(values) { return new Set(values.filter(value => typeof value === 'string').map(this.normalize).filter(Boolean)); }

  // Native frame snapshots can lag acknowledged event-time saves. Older bytes
  // must not erase a choice, but genuinely newer cross-view ABA saves still win.
  sync() {
    let raw, legacy;
    try {
      raw = this.storage.getItem(this.key);
      legacy = this.legacyKey ? this.storage.getItem(this.legacyKey) : null;
    } catch { return false; }
    const source = JSON.stringify([raw, legacy]);
    if (source === this.source) return false;
    const before = this.signature();
    let saved;
    try { saved = JSON.parse(raw); } catch {}
    const revision = Number.isSafeInteger(saved?.revision) ? saved.revision : 0;
    if (revision < this.revision) return false;
    this.source = source;
    this.revision = revision;
    if (saved?.version === 1 && typeof saved.collapsed === 'boolean' && Array.isArray(saved.exceptions)) {
      this.collapsed = saved.collapsed;
      this.exceptions = this.values(saved.exceptions);
    } else {
      this.collapsed = false;
      let folded;
      try { folded = JSON.parse(legacy); } catch {}
      this.exceptions = this.values(Array.isArray(folded) ? folded : []);
    }
    return before !== this.signature();
  }

  signature() { return JSON.stringify([this.collapsed, [...this.exceptions].sort()]); }
  has(group) { return this.collapsed !== this.exceptions.has(this.normalize(group)); }
  *[Symbol.iterator]() { if (this.collapsed) yield '*'; yield* this.exceptions; }
  add(group) { this.set(group, true); return this; }
  delete(group) { const before = this.has(group); this.set(group, false); return before; }
  set(group, collapsed) {
    const name = this.normalize(group);
    if (!name) return;
    collapsed === this.collapsed ? this.exceptions.delete(name) : this.exceptions.add(name);
  }
  toggle(group) {
    this.sync();
    this.set(group, !this.has(group));
    this.save();
  }
  toggleAll() { this.sync(); this.setAll(!this.collapsed); }
  setAll(collapsed) {
    this.sync();
    this.collapsed = collapsed;
    this.exceptions.clear();
    this.save();
  }
  save() {
    this.revision = Math.max(this.revision + 1, Date.now());
    const raw = JSON.stringify({version: 1, revision: this.revision, collapsed: this.collapsed, exceptions: [...this.exceptions].sort()});
    try {
      this.storage.setItem(this.key, raw);
      if (this.storage.getItem(this.key) === raw) this.source = JSON.stringify([raw, this.legacyKey ? this.storage.getItem(this.legacyKey) : null]);
    } catch {}
    // Refused writes retain memory; legacy bytes remain rollback data.
  }
}

// Preserve Git's public model and stored format while sharing its save policy.
export class RepositoryDisclosure extends GroupDisclosure {
  constructor(storage = globalThis.localStorage) {
    super(storage, {key: DISCLOSURE_KEY, legacyKey: LEGACY_FOLDS_KEY, normalize: canonical});
  }
}
