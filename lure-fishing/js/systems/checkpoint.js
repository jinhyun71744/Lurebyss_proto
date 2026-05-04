function overlaps(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}

const Checkpoint = {
  stage: null,
  checkpoints: [],
  activeIndex: -1,

  init(stage) {
    this.stage = stage;
    this.checkpoints = (stage.checkpoints || []).map((cp) => ({ ...cp }));
    this.activeIndex = -1;
    this.checkpoints.forEach((cp) => {
      cp.active = false;
      cp.flash = 0;
    });
  },

  update(player, dt) {
    let activatedIndex = null;
    const playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };
    this.checkpoints.forEach((cp, index) => {
      if (cp.flash > 0) {
        cp.flash = Math.max(0, cp.flash - dt);
      }
      if (overlaps(playerRect, cp) && this.activeIndex !== index) {
        this.activeIndex = index;
        cp.active = true;
        cp.flash = 0.6;
        activatedIndex = index;
        this.checkpoints.forEach((other, otherIndex) => {
          if (otherIndex !== index) {
            other.active = false;
          }
        });
      }
    });
    return activatedIndex;
  },

  getActiveIndex() {
    return this.activeIndex;
  },

  setActiveIndex(index) {
    if (!Array.isArray(this.checkpoints) || this.checkpoints.length === 0) {
      this.activeIndex = -1;
      return;
    }
    if (
      typeof index !== "number" ||
      index < 0 ||
      index >= this.checkpoints.length
    ) {
      this.activeIndex = -1;
      this.checkpoints.forEach((cp) => {
        cp.active = false;
        cp.flash = 0;
      });
      return;
    }
    this.activeIndex = index;
    this.checkpoints.forEach((cp, cpIndex) => {
      cp.active = cpIndex === index;
      cp.flash = 0;
    });
  },

  getRespawnPoint() {
    if (this.activeIndex >= 0) {
      const cp = this.checkpoints[this.activeIndex];
      return { x: cp.x, y: cp.y - 8 };
    }
    if (this.stage) {
      return { x: this.stage.spawn.x, y: this.stage.spawn.y };
    }
    return { x: 0, y: 0 };
  },

  respawn(player) {
    const point = this.getRespawnPoint();
    player.x = point.x;
    player.y = point.y;
    player.vx = 0;
    player.vy = 0;
    player.onGround = false;
    player.jumpCount = 0;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.wasFalling = false;
  },

  render(context) {
    this.checkpoints.forEach((cp) => {
      const isActive = cp.active;
      context.fillStyle = isActive ? "#4ad16b" : "#2b3b33";
      context.fillRect(cp.x, cp.y, cp.w, cp.h);
      if (cp.flash > 0) {
        context.fillStyle = `rgba(120, 255, 180, ${cp.flash})`;
        context.fillRect(cp.x - 2, cp.y - 2, cp.w + 4, cp.h + 4);
      }
    });
  },
};

export default Checkpoint;
