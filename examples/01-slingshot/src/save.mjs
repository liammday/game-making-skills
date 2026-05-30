// Versioned single-key localStorage with a migration ladder (best-practices §6).
// Pure logic: a storage object ({getItem,setItem}) is injected so this runs and
// unit-tests in Node as well as the browser. Store nothing secret here.
export const CURRENT_VERSION = 2;
export const KEY = 'slingshot:save';
export const DEFAULTS = { version: 2, highScore: 0 };

// Migration ladder: each step takes the prior-version object and returns the
// next version's shape. Add a new step whenever CURRENT_VERSION bumps.
function migrate(data) {
  let d = { ...data };
  if (d.version === 1) {
    // v1 stored the best score under `hi`; v2 renames it to `highScore`.
    d = { version: 2, highScore: d.hi ?? 0 };
  }
  return d;
}

export function load(storage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  try {
    if (!storage) return { ...DEFAULTS };
    const raw = storage.getItem(KEY);
    if (raw == null) return { ...DEFAULTS };
    let data = JSON.parse(raw);
    if (data == null || typeof data !== 'object') return { ...DEFAULTS };
    if (data.version !== CURRENT_VERSION) data = migrate(data);
    // Merge over defaults so any missing field is backfilled.
    return { ...DEFAULTS, ...data, version: CURRENT_VERSION };
  } catch {
    // Malformed JSON, private-mode read errors, etc. — fall back to defaults.
    return { ...DEFAULTS };
  }
}

export function save(storage, patch = {}) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return false;
  try {
    const current = load(store);
    const next = { ...current, ...patch, version: CURRENT_VERSION };
    store.setItem(KEY, JSON.stringify(next));
    return true;
  } catch {
    // QuotaExceededError, private-mode write blocks — swallow so the game runs.
    return false;
  }
}
