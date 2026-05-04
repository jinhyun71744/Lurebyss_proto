function overlaps(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}

function createItem(entry, tileSize) {
  const x = (entry.x || 0) * tileSize;
  const y = (entry.y || 0) * tileSize;
  return {
    id: entry.id || "item",
    type: entry.type || "hide",
    x,
    y,
    w: tileSize,
    h: tileSize,
  };
}

const Items = {
  items: [],

  init(stage) {
    const tileSize = stage.tileSize || 32;
    this.items = (stage.itemSpawns || stage.items || []).map((entry) =>
      createItem(entry, tileSize),
    );
  },

  update(player, input) {
    if (!input.justPressed("interact")) {
      return;
    }
    const playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };
    const canHide = Math.abs(player.vx) < 5 && Math.abs(player.vy) < 5;
    if (!canHide) {
      return;
    }

    this.items.forEach((item) => {
      if (item.type !== "hide") {
        return;
      }
      const expanded = {
        x: item.x - 6,
        y: item.y - 6,
        w: item.w + 12,
        h: item.h + 12,
      };
      if (overlaps(playerRect, expanded)) {
        player.hidden = true;
      }
    });
  },

  render(context) {
    this.items.forEach((item) => {
      context.fillStyle = item.type === "hide" ? "#4b3b2a" : "#555";
      context.fillRect(Math.round(item.x), Math.round(item.y), item.w, item.h);
      if (item.type === "hide") {
        context.fillStyle = "#8f7b5f";
        context.fillRect(
          Math.round(item.x + 6),
          Math.round(item.y + 6),
          item.w - 12,
          item.h - 12,
        );
      }
    });
  },
};

export default Items;
