function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const Detection = {
  value: 0,
  suppress: false,
  decayRate: 6,
  decayBoost: 2.4,
  activityWindow: 0.35,
  activityTimer: 0,
  lastSource: null,

  init(options = {}) {
    const { decayRate, decayBoost, activityWindow } = options;
    if (typeof decayRate === "number") {
      this.decayRate = decayRate;
    }
    if (typeof decayBoost === "number") {
      this.decayBoost = decayBoost;
    }
    if (typeof activityWindow === "number") {
      this.activityWindow = activityWindow;
    }
  },

  add(amount, source) {
    if (this.suppress) {
      return;
    }
    this.value = clamp(this.value + amount, 0, 100);
    this.activityTimer = this.activityWindow;
    this.lastSource = source || null;
  },

  tickDecay(dt) {
    if (this.suppress) {
      this.activityTimer = 0;
    }

    if (this.activityTimer > 0) {
      this.activityTimer = Math.max(0, this.activityTimer - dt);
      return;
    }

    const rate = this.decayRate * (this.suppress ? this.decayBoost : 1);
    this.value = clamp(this.value - rate * dt, 0, 100);
  },

  reset() {
    this.value = 0;
    this.activityTimer = 0;
    this.lastSource = null;
    this.suppress = false;
  },

  setSuppress(flag) {
    this.suppress = Boolean(flag);
  },
};

export default Detection;
