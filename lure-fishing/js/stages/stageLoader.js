const TILE_SOLID = "#";
const TILE_GOAL = "G";
const TILE_SEAWEED = "~";
const TILE_MUD = "M";
const TILE_URCHIN = "S";

function normalizeTiles(stageData) {
  const rawTiles = stageData.tiles || [];
  const height = stageData.height || rawTiles.length;
  const width = stageData.width || (rawTiles[0] ? rawTiles[0].length : 0);

  const tiles = [];
  for (let y = 0; y < height; y += 1) {
    const row = rawTiles[y] || "";
    const cells = Array.isArray(row) ? row.slice() : row.split("");
    while (cells.length < width) {
      cells.push(".");
    }
    tiles.push(cells.slice(0, width));
  }

  return { tiles, width, height };
}

function createStage(stageData) {
  const tileSize = stageData.tileSize || 32;
  const normalized = normalizeTiles(stageData);
  const tiles = normalized.tiles;
  const width = normalized.width;
  const height = normalized.height;

  const solids = [];
  let goalTile = null;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const tile = tiles[y][x];
      if (tile === TILE_SOLID) {
        solids.push({
          x: x * tileSize,
          y: y * tileSize,
          w: tileSize,
          h: tileSize,
        });
      } else if (tile === TILE_GOAL && !goalTile) {
        goalTile = { x, y };
      }
    }
  }

  const spawnTile = stageData.spawn || [1, 1];
  const spawn = {
    x: spawnTile[0] * tileSize,
    y: spawnTile[1] * tileSize,
  };

  let goalRect = null;
  if (Array.isArray(stageData.goal)) {
    goalRect = {
      x: stageData.goal[0] * tileSize,
      y: stageData.goal[1] * tileSize,
      w: tileSize,
      h: tileSize,
    };
  } else if (goalTile) {
    goalRect = {
      x: goalTile.x * tileSize,
      y: goalTile.y * tileSize,
      w: tileSize,
      h: tileSize,
    };
  }

  const checkpoints = Array.isArray(stageData.checkpoints)
    ? stageData.checkpoints.map((point) => ({
        x: point[0] * tileSize,
        y: point[1] * tileSize,
        w: tileSize,
        h: tileSize,
        active: false,
        flash: 0,
      }))
    : [];

  const enemySpawns = Array.isArray(stageData.enemies)
    ? stageData.enemies.map((entry) => ({ ...entry }))
    : [];

  const itemSpawns = Array.isArray(stageData.items)
    ? stageData.items.map((entry) => ({ ...entry }))
    : [];

  return {
    id: stageData.id,
    biome: stageData.biome,
    forcedLure: stageData.forcedLure || null,
    tileSize,
    width,
    height,
    tiles,
    solids,
    spawn,
    goalRect,
    checkpoints,
    enemySpawns,
    itemSpawns,
    worldWidth: width * tileSize,
    worldHeight: height * tileSize,
  };
}

async function loadStageData(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Stage load failed: ${response.status}`);
  }
  return response.json();
}

function renderStage(context, stage, camera) {
  const tileSize = stage.tileSize;
  const viewX = camera ? camera.x : 0;
  const viewY = camera ? camera.y : 0;
  const viewW = camera ? camera.w : stage.worldWidth;
  const viewH = camera ? camera.h : stage.worldHeight;

  const startCol = Math.max(0, Math.floor(viewX / tileSize));
  const endCol = Math.min(
    stage.width - 1,
    Math.ceil((viewX + viewW) / tileSize),
  );
  const startRow = Math.max(0, Math.floor(viewY / tileSize));
  const endRow = Math.min(
    stage.height - 1,
    Math.ceil((viewY + viewH) / tileSize),
  );

  for (let y = startRow; y <= endRow; y += 1) {
    for (let x = startCol; x <= endCol; x += 1) {
      const tile = stage.tiles[y][x];
      if (tile === TILE_SOLID) {
        context.fillStyle = "#c2b280";
        context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      } else if (tile === TILE_GOAL) {
        context.fillStyle = "#f5d76e";
        context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      } else if (tile === TILE_SEAWEED) {
        context.fillStyle = "#2f7a4a";
        context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      } else if (tile === TILE_MUD) {
        context.fillStyle = "#6b4b3e";
        context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      } else if (tile === TILE_URCHIN) {
        context.fillStyle = "#5b3d86";
        context.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      }
    }
  }
}

function getTileAt(stage, worldX, worldY) {
  const col = Math.floor(worldX / stage.tileSize);
  const row = Math.floor(worldY / stage.tileSize);
  if (row < 0 || row >= stage.height || col < 0 || col >= stage.width) {
    return null;
  }
  return stage.tiles[row][col];
}

function hasTileInRect(stage, rect, tileCode) {
  const minCol = Math.max(0, Math.floor(rect.x / stage.tileSize));
  const maxCol = Math.min(
    stage.width - 1,
    Math.floor((rect.x + rect.w - 1) / stage.tileSize),
  );
  const minRow = Math.max(0, Math.floor(rect.y / stage.tileSize));
  const maxRow = Math.min(
    stage.height - 1,
    Math.floor((rect.y + rect.h - 1) / stage.tileSize),
  );

  for (let row = minRow; row <= maxRow; row += 1) {
    for (let col = minCol; col <= maxCol; col += 1) {
      if (stage.tiles[row][col] === tileCode) {
        return true;
      }
    }
  }
  return false;
}

function overlaps(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}

function isGoalReached(player, stage) {
  if (!stage.goalRect) {
    return false;
  }
  const playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };
  return overlaps(playerRect, stage.goalRect);
}

export {
  createStage,
  loadStageData,
  renderStage,
  isGoalReached,
  getTileAt,
  hasTileInRect,
};
