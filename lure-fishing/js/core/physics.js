export const GRAVITY = 1800;
export const MAX_FALL_SPEED = 1400;

function overlaps(a, b) {
  return (
    a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
  );
}

export function moveAndCollide(body, solids, dt) {
  const result = {
    onGround: false,
    hitCeiling: false,
    hitWall: false,
  };

  body.x += body.vx * dt;
  solids.forEach((solid) => {
    if (!overlaps(body, solid)) {
      return;
    }
    if (body.vx > 0) {
      body.x = solid.x - body.w;
      body.vx = 0;
      result.hitWall = true;
    } else if (body.vx < 0) {
      body.x = solid.x + solid.w;
      body.vx = 0;
      result.hitWall = true;
    }
  });

  body.y += body.vy * dt;
  solids.forEach((solid) => {
    if (!overlaps(body, solid)) {
      return;
    }
    if (body.vy > 0) {
      body.y = solid.y - body.h;
      body.vy = 0;
      result.onGround = true;
    } else if (body.vy < 0) {
      body.y = solid.y + solid.h;
      body.vy = 0;
      result.hitCeiling = true;
    }
  });

  return result;
}
