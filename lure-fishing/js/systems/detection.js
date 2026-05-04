import { getTileAt } from "../stages/stageLoader.js";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const ACTION_BASE_RADIUS = {
  jump: 180,
  fall: 160,
  land: 240,
  doubleJump: 210,
  dash: 260,
  move: 140,
  metal: 200,
  default: 160,
};

const ACTION_SCALE = {
  jump: 1,
  fall: 0.9,
  land: 1.1,
  doubleJump: 1.05,
  dash: 1.2,
  move: 0.6,
  metal: 0.7,
  default: 1,
};

function getActionBase(action) {
  if (
    action &&
    Object.prototype.hasOwnProperty.call(ACTION_BASE_RADIUS, action)
  ) {
    return ACTION_BASE_RADIUS[action];
  }
  return ACTION_BASE_RADIUS.default;
}

function getActionScale(action) {
  if (action && Object.prototype.hasOwnProperty.call(ACTION_SCALE, action)) {
    return ACTION_SCALE[action];
  }
  return ACTION_SCALE.default;
}

function getPenalty(lure, action) {
  if (!lure || !lure.penalty) {
    return 0;
  }
  const value = lure.penalty[action];
  return typeof value === "number" ? value : 0;
}

function getLureWeight(enemy, lureId) {
  if (!enemy || !lureId) {
    return 1;
  }
  const weights = enemy.lureWeights;
  if (weights && typeof weights[lureId] === "number") {
    return weights[lureId];
  }
  return 1;
}

function getEnemyHearingRadius(enemy, stage) {
  if (!enemy || typeof enemy.detectionRadius !== "number") {
    return 0;
  }
  let radius = enemy.detectionRadius;
  if (radius <= 0) {
    return 0;
  }
  if (stage) {
    const inMud =
      getTileAt(stage, enemy.x + enemy.w * 0.5, enemy.y + enemy.h * 0.5) ===
      "M";
    if (inMud) {
      radius *= 0.5;
    }
  }
  return radius;
}

const Detection = {
  decayRate: 6,
  decayBoost: 2.4,
  activityWindow: 0.35,
  radiusScale: 3,
  minRadius: 120,
  maxRadius: 420,

  init(options = {}) {
    const {
      decayRate,
      decayBoost,
      activityWindow,
      radiusScale,
      minRadius,
      maxRadius,
    } = options;
    if (typeof decayRate === "number") {
      this.decayRate = decayRate;
    }
    if (typeof decayBoost === "number") {
      this.decayBoost = decayBoost;
    }
    if (typeof activityWindow === "number") {
      this.activityWindow = activityWindow;
    }
    if (typeof radiusScale === "number") {
      this.radiusScale = radiusScale;
    }
    if (typeof minRadius === "number") {
      this.minRadius = minRadius;
    }
    if (typeof maxRadius === "number") {
      this.maxRadius = maxRadius;
    }
  },

  pulse(enemies, player, action, lure, stage, options = {}) {
    if (!Array.isArray(enemies) || !player) {
      return;
    }
    if (options.suppress) {
      return;
    }
    const amount =
      typeof options.amount === "number"
        ? options.amount
        : getPenalty(lure, action);
    if (amount <= 0) {
      return;
    }

    const baseRadius = getActionBase(action);
    const radius = clamp(
      baseRadius + amount * this.radiusScale,
      this.minRadius,
      this.maxRadius,
    );
    const actionScale = getActionScale(action);
    const lureId = lure && lure.id ? lure.id : null;
    const px = player.x + player.w * 0.5;
    const py = player.y + player.h * 0.5;

    enemies.forEach((enemy) => {
      const hearingRadius = getEnemyHearingRadius(enemy, stage);
      if (hearingRadius <= 0) {
        return;
      }
      const effectiveRadius = Math.min(radius, hearingRadius);
      if (effectiveRadius <= 0) {
        return;
      }
      const dx = px - (enemy.x + enemy.w * 0.5);
      const dy = py - (enemy.y + enemy.h * 0.5);
      const distSq = dx * dx + dy * dy;
      const radiusSq = effectiveRadius * effectiveRadius;
      if (distSq > radiusSq) {
        return;
      }

      const dist = Math.sqrt(distSq);
      const falloff = Math.max(0, 1 - dist / effectiveRadius);
      const weight = getLureWeight(enemy, lureId);
      const gain = amount * actionScale * weight * falloff;
      if (gain <= 0) {
        return;
      }
      const maxValue =
        typeof enemy.detectionMax === "number" ? enemy.detectionMax : 100;
      const current = typeof enemy.detection === "number" ? enemy.detection : 0;
      enemy.detection = clamp(current + gain, 0, maxValue);
      const activityWindow =
        typeof enemy.activityWindow === "number"
          ? enemy.activityWindow
          : this.activityWindow;
      enemy.activityTimer = activityWindow;
    });
  },

  tick(enemies, dt, options = {}) {
    if (!Array.isArray(enemies)) {
      return;
    }
    const suppress = Boolean(options.suppress);
    enemies.forEach((enemy) => {
      const activity =
        typeof enemy.activityTimer === "number" ? enemy.activityTimer : 0;
      if (activity > 0) {
        enemy.activityTimer = Math.max(0, activity - dt);
        return;
      }

      const decayRate =
        typeof enemy.detectionDecay === "number"
          ? enemy.detectionDecay
          : this.decayRate;
      const decayBoost =
        typeof enemy.decayBoost === "number"
          ? enemy.decayBoost
          : this.decayBoost;
      const rate = decayRate * (suppress ? decayBoost : 1);
      const maxValue =
        typeof enemy.detectionMax === "number" ? enemy.detectionMax : 100;
      const current = typeof enemy.detection === "number" ? enemy.detection : 0;
      enemy.detection = clamp(current - rate * dt, 0, maxValue);
    });
  },

  reset(enemies) {
    if (!Array.isArray(enemies)) {
      return;
    }
    enemies.forEach((enemy) => {
      enemy.detection = 0;
      enemy.activityTimer = 0;
      enemy.state = "patrol";
    });
  },

  getMax(enemies) {
    if (!Array.isArray(enemies)) {
      return 0;
    }
    let maxValue = 0;
    enemies.forEach((enemy) => {
      const value = typeof enemy.detection === "number" ? enemy.detection : 0;
      if (value > maxValue) {
        maxValue = value;
      }
    });
    return maxValue;
  },
};

export default Detection;
