import { getTileAt, hasTileInRect } from "../stages/stageLoader.js";

const DEFAULTS = {
  width: 28,
  height: 18,
  threshold: 60,
  chaseSpeed: 90,
  patrolSpeed: 40,
  patrolRangeTiles: 4,
  detectionRadius: 220,
  eyeColor: "#7ec8ff",
  type: "normal",
  reactLure: null,
  reactLow: 30,
  reactHigh: 95,
  patrolAxis: "x",
  stunDuration: 1.2,
};

function toWorld(value, tileSize) {
  return value * tileSize;
}

function overlaps(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}

function createEnemy(def, spawn, tileSize) {
  const tileX = typeof spawn.x === "number" ? spawn.x : spawn[0];
  const tileY = typeof spawn.y === "number" ? spawn.y : spawn[1];

  const patrolRangeTiles =
    typeof spawn.patrolRange === "number"
      ? spawn.patrolRange
      : DEFAULTS.patrolRangeTiles;

  const patrolAxis =
    spawn.axis || spawn.patrolAxis || def.patrolAxis || DEFAULTS.patrolAxis;

  const reactLure = spawn.reactLure || def.reactLure || DEFAULTS.reactLure;

  const reactLow =
    typeof spawn.reactLow === "number"
      ? spawn.reactLow
      : (def.reactLow ?? DEFAULTS.reactLow);

  const reactHigh =
    typeof spawn.reactHigh === "number"
      ? spawn.reactHigh
      : (def.reactHigh ?? DEFAULTS.reactHigh);

  return {
    id: def.id,
    type: def.type || DEFAULTS.type,
    x: toWorld(tileX, tileSize),
    y: toWorld(tileY, tileSize),
    w: def.width || DEFAULTS.width,
    h: def.height || DEFAULTS.height,

    vx: def.patrolSpeed || DEFAULTS.patrolSpeed,
    vy: 0,
    state: "patrol",

    threshold: def.threshold ?? DEFAULTS.threshold,
    chaseSpeed: def.chaseSpeed || DEFAULTS.chaseSpeed,
    patrolSpeed: def.patrolSpeed || DEFAULTS.patrolSpeed,
    detectionRadius: def.detectionRadius || DEFAULTS.detectionRadius,
    eyeColor: def.eyeColor || DEFAULTS.eyeColor,

    originX: toWorld(tileX, tileSize),
    originY: toWorld(tileY, tileSize),

    patrolMin: toWorld(tileX, tileSize) - patrolRangeTiles * tileSize,
    patrolMax: toWorld(tileX, tileSize) + patrolRangeTiles * tileSize,
    patrolMinY: toWorld(tileY, tileSize) - patrolRangeTiles * tileSize,
    patrolMaxY: toWorld(tileY, tileSize) + patrolRangeTiles * tileSize,

    patrolAxis,
    facing: 1,

    reactLure,
    reactLow,
    reactHigh,

    stunTimer: 0,
    stunDuration: def.stunDuration || DEFAULTS.stunDuration,
  };
}

function createEnemies(defs, spawns, tileSize) {
  const map = new Map(defs.map((def) => [def.id, def]));

  return (spawns || [])
    .map((spawn) => {
      const def = map.get(spawn.id);
      if (!def) return null;
      return createEnemy(def, spawn, tileSize);
    })
    .filter(Boolean);
}

function getThreshold(enemy, currentLureId) {
  if (enemy.type !== "lure_reactive") {
    return enemy.threshold;
  }
  if (enemy.reactLure && currentLureId === enemy.reactLure) {
    return enemy.reactLow;
  }
  return enemy.reactHigh;
}

function updateEnemies(
  enemies,
  player,
  detectionValue,
  dt,
  onPlayerDeath,
  currentLureId,
  stage,
) {
  const playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };

  enemies.forEach((enemy) => {
    const dx = player.x + player.w * 0.5 - (enemy.x + enemy.w * 0.5);
    const dy = player.y + player.h * 0.5 - (enemy.y + enemy.h * 0.5);

    const inMud = stage
      ? getTileAt(stage, enemy.x + enemy.w * 0.5, enemy.y + enemy.h * 0.5) ===
        "M"
      : false;

    const radius = enemy.detectionRadius * (inMud ? 0.5 : 1);
    const distSq = dx * dx + dy * dy;
    const radiusSq = radius * radius;
    const threshold = getThreshold(enemy, currentLureId);

    if (stage) {
      const enemyRect = { x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h };
      if (hasTileInRect(stage, enemyRect, "S")) {
        enemy.stunTimer = Math.max(enemy.stunTimer, enemy.stunDuration);
      }
    }

    if (enemy.stunTimer > 0) {
      enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
      enemy.vx = 0;
      enemy.vy = 0;
    } else {
      if (enemy.type !== "crab" && enemy.type !== "patrol_fixed") {
        if (detectionValue >= threshold && distSq <= radiusSq) {
          enemy.state = "chase";
        } else if (detectionValue < threshold - 10) {
          enemy.state = "patrol";
        }
      }

      if (enemy.state === "chase") {
        enemy.vx = Math.sign(dx || enemy.facing) * enemy.chaseSpeed;
        enemy.vy = Math.sign(dy) * enemy.chaseSpeed;
      } else if (enemy.type === "patrol_fixed") {
        if (enemy.patrolAxis === "y") {
          if (enemy.y <= enemy.patrolMinY) {
            enemy.vy = Math.abs(enemy.patrolSpeed);
          } else if (enemy.y + enemy.h >= enemy.patrolMaxY) {
            enemy.vy = -Math.abs(enemy.patrolSpeed);
          }
          enemy.vx = 0;
        } else {
          if (enemy.x <= enemy.patrolMin) {
            enemy.vx = Math.abs(enemy.patrolSpeed);
          } else if (enemy.x + enemy.w >= enemy.patrolMax) {
            enemy.vx = -Math.abs(enemy.patrolSpeed);
          }
          enemy.vy = 0;
        }
      } else if (enemy.type === "crab") {
        enemy.vx = 0;
        enemy.vy = 0;
      } else {
        if (enemy.x <= enemy.patrolMin) {
          enemy.vx = Math.abs(enemy.patrolSpeed);
        } else if (enemy.x + enemy.w >= enemy.patrolMax) {
          enemy.vx = -Math.abs(enemy.patrolSpeed);
        }

        const yDelta = enemy.originY - enemy.y;
        if (Math.abs(yDelta) <= 2) {
          enemy.y = enemy.originY;
          enemy.vy = 0;
        } else {
          enemy.vy = Math.sign(yDelta) * enemy.patrolSpeed;
        }
      }
    }

    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;

    if (enemy.vx !== 0) {
      enemy.facing = Math.sign(enemy.vx);
    }

    const enemyRect = { x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h };
    if (overlaps(playerRect, enemyRect)) {
      const mode = enemy.type === "instakill" ? "instakill" : "kill";
      onPlayerDeath({ mode, enemy });
    }
  });
}

function renderEnemies(context, enemies) {
  enemies.forEach((enemy) => {
    let bodyColor = "#3a6ea5";

    if (enemy.type === "crab") bodyColor = "#c97a3d";
    else if (enemy.type === "patrol_fixed") bodyColor = "#6ad36a";
    else if (enemy.type === "instakill") bodyColor = "#d64242";
    else if (enemy.type === "lure_reactive") bodyColor = "#8b6bd9";

    if (enemy.type === "instakill") {
      context.fillStyle = "rgba(214, 66, 66, 0.35)";
      context.beginPath();
      context.arc(
        Math.round(enemy.x + enemy.w * 0.5),
        Math.round(enemy.y + enemy.h * 0.5),
        Math.max(enemy.w, enemy.h),
        0,
        Math.PI * 2,
      );
      context.fill();
    }

    context.fillStyle = bodyColor;
    context.fillRect(
      Math.round(enemy.x),
      Math.round(enemy.y),
      enemy.w,
      enemy.h,
    );

    if (enemy.type === "crab") {
      context.fillStyle = "#9a5b2c";
      context.fillRect(Math.round(enemy.x - 4), Math.round(enemy.y + 6), 4, 4);
      context.fillRect(
        Math.round(enemy.x + enemy.w),
        Math.round(enemy.y + 6),
        4,
        4,
      );
    }

    const eyeX = enemy.x + (enemy.facing >= 0 ? enemy.w - 6 : 4);
    const eyeY = enemy.y + 4;

    context.fillStyle = enemy.eyeColor || DEFAULTS.eyeColor;
    context.beginPath();
    context.arc(Math.round(eyeX), Math.round(eyeY), 3, 0, Math.PI * 2);
    context.fill();
  });
}

export { createEnemies, updateEnemies, renderEnemies };
