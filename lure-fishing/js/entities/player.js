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
};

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
    enterAirState() {},
    enterGroundState() {},
  };
}

function updatePlayer(player, dt, solids) {
  const wasOnGround = player.onGround;

  const left = Input.isDown("left");
  const right = Input.isDown("right");
  let moveDir = 0;
  if (left && !right) {
    moveDir = -1;
  } else if (right && !left) {
    moveDir = 1;
  }

  if (moveDir !== 0) {
    player.vx += moveDir * PLAYER_CONFIG.accel * dt;
    player.facing = moveDir;
  } else if (player.vx !== 0) {
    const friction = PLAYER_CONFIG.friction * dt;
    if (player.vx > 0) {
      player.vx = Math.max(0, player.vx - friction);
    } else {
      player.vx = Math.min(0, player.vx + friction);
    }
  }

  player.vx = Math.max(
    -PLAYER_CONFIG.maxSpeed,
    Math.min(PLAYER_CONFIG.maxSpeed, player.vx),
  );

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

  if (
    player.jumpBufferTimer > 0 &&
    (player.onGround || player.coyoteTimer > 0)
  ) {
    player.vy = -PLAYER_CONFIG.jumpSpeed;
    player.jumpBufferTimer = 0;
    player.coyoteTimer = 0;
    player.jumpHoldTime = 0;
    player.isJumping = true;
    player.onGround = false;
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

  if (player.onGround && player.jumpBufferTimer > 0) {
    player.vy = -PLAYER_CONFIG.jumpSpeed;
    player.jumpBufferTimer = 0;
    player.coyoteTimer = 0;
    player.jumpHoldTime = 0;
    player.isJumping = true;
    player.onGround = false;
  }

  if (player.onGround) {
    player.isJumping = false;
    player.jumpHoldTime = 0;
  }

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
