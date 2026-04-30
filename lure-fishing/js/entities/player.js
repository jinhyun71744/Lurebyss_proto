import Input from "../core/input.js";
import { GRAVITY, MAX_FALL_SPEED, moveAndCollide } from "../core/physics.js";

const PLAYER_CONFIG = {
  width: 24,
  height: 32,
  accel: 2400,
  maxSpeed: 260,
  friction: 2200,
  jumpSpeed: 520,
  jumpHoldBoost: 900,
  jumpHoldMax: 0.18,
  jumpCutMultiplier: 0.45,
  coyoteTime: 0.08,
  jumpBufferTime: 0.12,
  fastFallGravity: 1.6,
  fastFallMax: 1.35,
  maxFallSpeed: MAX_FALL_SPEED,
  dashSpeed: 560,
  dashDuration: 0.16,
  dashCooldown: 0.35,
  noGravityAccel: 2000,
  noGravityMaxSpeed: 230,
  noGravityFriction: 1800,
  movePenaltyInterval: 0.25,
};

function applyAxisMovement(value, dir, accel, maxSpeed, friction, dt) {
  if (dir !== 0) {
    value += dir * accel * dt;
  } else if (value !== 0) {
    const drag = friction * dt;
    if (value > 0) {
      value = Math.max(0, value - drag);
    } else {
      value = Math.min(0, value + drag);
    }
  }

  if (value > maxSpeed) {
    return maxSpeed;
  }
  if (value < -maxSpeed) {
    return -maxSpeed;
  }
  return value;
}

function createPlayer(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    w: PLAYER_CONFIG.width,
    h: PLAYER_CONFIG.height,
    onGround: false,
    facing: 1,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpHoldTime: 0,
    isJumping: false,
    jumpCount: 0,
    dashTimer: 0,
    dashCooldown: 0,
    movePenaltyTimer: 0,
    wasFalling: false,
    hidden: false,
    onJump() {},
    onFall() {},
    onDoubleJump() {},
    onDash() {},
    onMove() {},
    enterAirState() {},
    enterGroundState() {},
  };
}

function updatePlayer(player, dt, solids, abilities = {}) {
  const wasOnGround = player.onGround;
  const allowDoubleJump = Boolean(abilities.doubleJump);
  const allowDash = Boolean(abilities.dash);
  const noGravity = Boolean(abilities.noGravity);

  if (noGravity) {
    const left = Input.isDown("left");
    const right = Input.isDown("right");
    const up = Input.isDown("jump");
    const down = Input.isDown("down");
    let moveX = 0;
    let moveY = 0;
    if (left && !right) {
      moveX = -1;
    } else if (right && !left) {
      moveX = 1;
    }
    if (up && !down) {
      moveY = -1;
    } else if (down && !up) {
      moveY = 1;
    }

    player.vx = applyAxisMovement(
      player.vx,
      moveX,
      PLAYER_CONFIG.noGravityAccel,
      PLAYER_CONFIG.noGravityMaxSpeed,
      PLAYER_CONFIG.noGravityFriction,
      dt,
    );
    player.vy = applyAxisMovement(
      player.vy,
      moveY,
      PLAYER_CONFIG.noGravityAccel,
      PLAYER_CONFIG.noGravityMaxSpeed,
      PLAYER_CONFIG.noGravityFriction,
      dt,
    );

    if (moveX !== 0) {
      player.facing = moveX;
    }

    if (moveX !== 0 || moveY !== 0) {
      player.movePenaltyTimer -= dt;
      if (player.movePenaltyTimer <= 0) {
        player.onMove();
        player.movePenaltyTimer = PLAYER_CONFIG.movePenaltyInterval;
      }
    } else {
      player.movePenaltyTimer = 0;
    }

    const collision = moveAndCollide(player, solids, dt);
    player.onGround = collision.onGround;

    if (wasOnGround && !player.onGround) {
      player.enterAirState();
    }
    if (!wasOnGround && player.onGround) {
      player.enterGroundState();
    }
    player.wasFalling = false;
    return;
  }

  const left = Input.isDown("left");
  const right = Input.isDown("right");
  let moveDir = 0;
  if (left && !right) {
    moveDir = -1;
  } else if (right && !left) {
    moveDir = 1;
  }

  if (player.dashCooldown > 0) {
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  }

  if (allowDash && Input.justPressed("dash") && player.dashCooldown <= 0) {
    player.dashTimer = PLAYER_CONFIG.dashDuration;
    player.dashCooldown = PLAYER_CONFIG.dashCooldown;
    player.onDash();
  }

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.vx = player.facing * PLAYER_CONFIG.dashSpeed;
  } else {
    player.vx = applyAxisMovement(
      player.vx,
      moveDir,
      PLAYER_CONFIG.accel,
      PLAYER_CONFIG.maxSpeed,
      PLAYER_CONFIG.friction,
      dt,
    );
    if (moveDir !== 0) {
      player.facing = moveDir;
    }
  }

  if (Input.justPressed("jump")) {
    player.jumpBufferTimer = PLAYER_CONFIG.jumpBufferTime;
  } else if (player.jumpBufferTimer > 0) {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (player.onGround) {
    player.coyoteTimer = PLAYER_CONFIG.coyoteTime;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  if (player.onGround) {
    player.jumpCount = 0;
  }

  if (player.jumpBufferTimer > 0) {
    const canGroundJump = player.onGround || player.coyoteTimer > 0;
    const canAirJump =
      allowDoubleJump && !player.onGround && player.jumpCount < 2;
    if (canGroundJump || canAirJump) {
      player.vy = -PLAYER_CONFIG.jumpSpeed;
      player.jumpBufferTimer = 0;
      player.coyoteTimer = 0;
      player.jumpHoldTime = 0;
      player.isJumping = true;
      player.onGround = false;
      player.jumpCount += 1;
      if (canAirJump && !canGroundJump) {
        player.onDoubleJump();
      } else {
        player.onJump();
      }
    }
  }

  const jumpHeld = Input.isDown("jump");
  if (!jumpHeld && player.isJumping && player.vy < 0) {
    player.vy *= PLAYER_CONFIG.jumpCutMultiplier;
    player.isJumping = false;
  }

  if (
    jumpHeld &&
    player.isJumping &&
    player.jumpHoldTime < PLAYER_CONFIG.jumpHoldMax &&
    player.vy < 0
  ) {
    player.vy -= PLAYER_CONFIG.jumpHoldBoost * dt;
    player.jumpHoldTime += dt;
  }

  const fastFall = Input.isDown("down") && player.vy > 0;
  const gravityScale = fastFall ? PLAYER_CONFIG.fastFallGravity : 1;
  const maxFall =
    PLAYER_CONFIG.maxFallSpeed * (fastFall ? PLAYER_CONFIG.fastFallMax : 1);

  player.vy = Math.min(player.vy + GRAVITY * gravityScale * dt, maxFall);

  const collision = moveAndCollide(player, solids, dt);
  player.onGround = collision.onGround;

  if (player.dashTimer > 0 && collision.hitWall) {
    player.dashTimer = 0;
    player.vx = 0;
  }

  if (player.onGround && player.jumpBufferTimer > 0) {
    player.vy = -PLAYER_CONFIG.jumpSpeed;
    player.jumpBufferTimer = 0;
    player.coyoteTimer = 0;
    player.jumpHoldTime = 0;
    player.isJumping = true;
    player.onGround = false;
    player.jumpCount = 1;
    player.onJump();
  }

  if (player.onGround) {
    player.isJumping = false;
    player.jumpHoldTime = 0;
    player.jumpCount = 0;
  }

  const isFalling = player.vy > 0 && !player.onGround;
  if (isFalling && !player.wasFalling) {
    player.onFall();
  }
  player.wasFalling = isFalling;

  if (wasOnGround && !player.onGround) {
    player.enterAirState();
  }
  if (!wasOnGround && player.onGround) {
    player.enterGroundState();
  }
}

function renderPlayer(player, context) {
  context.fillStyle = "#7ec8ff";
  context.fillRect(
    Math.round(player.x),
    Math.round(player.y),
    player.w,
    player.h,
  );
}

export { PLAYER_CONFIG, createPlayer, updatePlayer, renderPlayer };
