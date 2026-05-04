const STORAGE_KEY = "lure-fishing.codex";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { enemies: [], lures: [] };
    }
    const parsed = JSON.parse(raw);
    return {
      enemies: Array.isArray(parsed.enemies) ? parsed.enemies : [],
      lures: Array.isArray(parsed.lures) ? parsed.lures : [],
    };
  } catch (error) {
    return { enemies: [], lures: [] };
  }
}

function saveState(state) {
  const payload = {
    enemies: Array.from(state.enemies),
    lures: Array.from(state.lures),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

const Codex = {
  enemies: new Set(),
  lures: new Set(),
  onNewEntry: null,

  init(options = {}) {
    const state = loadState();
    this.enemies = new Set(state.enemies);
    this.lures = new Set(state.lures);
    this.onNewEntry =
      typeof options.onNewEntry === "function" ? options.onNewEntry : null;
  },

  registerEnemy(id) {
    if (!id || this.enemies.has(id)) {
      return false;
    }
    this.enemies.add(id);
    saveState(this);
    if (this.onNewEntry) {
      this.onNewEntry(`New entry: ${id}`);
    }
    return true;
  },

  registerLure(id) {
    if (!id || this.lures.has(id)) {
      return false;
    }
    this.lures.add(id);
    saveState(this);
    if (this.onNewEntry) {
      this.onNewEntry(`New entry: ${id}`);
    }
    return true;
  },

  isEnemyKnown(id) {
    return this.enemies.has(id);
  },

  isLureKnown(id) {
    return this.lures.has(id);
  },

  getState() {
    return {
      enemies: new Set(this.enemies),
      lures: new Set(this.lures),
    };
  },

  getSnapshot() {
    return {
      enemies: Array.from(this.enemies),
      lures: Array.from(this.lures),
    };
  },

  applyState(state) {
    if (!state || typeof state !== "object") {
      return;
    }
    const enemies = Array.isArray(state.enemies) ? state.enemies : [];
    const lures = Array.isArray(state.lures) ? state.lures : [];
    this.enemies = new Set(enemies);
    this.lures = new Set(lures);
    saveState(this);
  },
};

export default Codex;
