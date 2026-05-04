const STORAGE_KEY = "lure-fishing.save";

const Save = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  },

  has() {
    return Boolean(localStorage.getItem(STORAGE_KEY));
  },

  write(payload) {
    if (!payload || typeof payload !== "object") {
      return false;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (error) {
      return false;
    }
  },

  clear() {
    localStorage.removeItem(STORAGE_KEY);
  },
};

export default Save;
