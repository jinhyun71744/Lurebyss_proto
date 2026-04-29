function normalizeAbility(ability) {
  if (!ability) {
    return [];
  }
  if (Array.isArray(ability)) {
    return ability;
  }
  return [ability];
}

const Lure = {
  data: [],
  inventory: [],
  current: null,
  swapsLeft: 0,
  maxSwaps: 3,

  init(lureData, options = {}) {
    this.data = Array.isArray(lureData) ? lureData : [];
    this.maxSwaps = typeof options.maxSwaps === "number" ? options.maxSwaps : 3;
    this.swapsLeft = this.maxSwaps;

    if (Array.isArray(options.inventory) && options.inventory.length > 0) {
      this.inventory = options.inventory.slice();
    } else {
      this.inventory = this.data.map((lure) => lure.id);
    }

    const startingId = options.startingId || this.inventory[0];
    if (startingId) {
      this.equip(startingId, { force: true });
    }
  },

  getById(id) {
    return this.data.find((lure) => lure.id === id) || null;
  },

  equip(id, options = {}) {
    const force = Boolean(options.force);
    const next = this.getById(id);
    if (!next) {
      return { ok: false, reason: "missing" };
    }
    if (!this.inventory.includes(id)) {
      return { ok: false, reason: "not_owned" };
    }
    if (this.current && this.current.id === id) {
      return { ok: false, reason: "same" };
    }
    if (!force && this.swapsLeft <= 0) {
      return { ok: false, reason: "no_swaps" };
    }

    this.current = next;
    if (!force) {
      this.swapsLeft = Math.max(0, this.swapsLeft - 1);
    }
    return { ok: true };
  },

  getPenalty(action) {
    if (!this.current || !this.current.penalty) {
      return 0;
    }
    const value = this.current.penalty[action];
    return typeof value === "number" ? value : 0;
  },

  getAbilityState() {
    const abilities = normalizeAbility(
      this.current ? this.current.ability : null,
    );
    return {
      doubleJump: abilities.includes("doubleJump"),
      dash: abilities.includes("dash"),
      noGravity: abilities.includes("noGravity"),
    };
  },

  getHudData() {
    if (!this.current) {
      return {
        name: "Unknown",
        color: "#7ec8ff",
        icon: null, // 또는 기본 이미지 경로
        swapsLeft: this.swapsLeft,
        maxSwaps: this.maxSwaps,
      };
    }
    return {
      name: this.current.name,
      color: this.current.color,
      icon: this.current.icon, // 루어 데이터에 정의된 아이콘 경로 추가
      swapsLeft: this.swapsLeft,
      maxSwaps: this.maxSwaps,
    };
  },
};

export default Lure;
