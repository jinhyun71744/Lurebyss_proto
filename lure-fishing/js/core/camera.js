function createCamera(viewWidth, viewHeight) {
  const deadZoneWidth = Math.round(viewWidth * 0.55);
  const deadZoneHeight = Math.round(viewHeight * 0.28);

  return {
    x: 0,
    y: 0,
    w: viewWidth,
    h: viewHeight,
    smooth: 0.15,
    deadZone: {
      x: Math.round((viewWidth - deadZoneWidth) / 2),
      y: Math.round(viewHeight * 0.22),
      w: deadZoneWidth,
      h: deadZoneHeight,
    },
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function updateCamera(camera, target, stage) {
  const targetX = target.x + target.w * 0.5;
  const targetY = target.y + target.h * 0.5;

  let nextX = camera.x;
  let nextY = camera.y;

  const dzLeft = camera.x + camera.deadZone.x;
  const dzRight = dzLeft + camera.deadZone.w;
  if (targetX < dzLeft) {
    nextX = targetX - camera.deadZone.x;
  } else if (targetX > dzRight) {
    nextX = targetX - camera.deadZone.x - camera.deadZone.w;
  }

  const dzTop = camera.y + camera.deadZone.y;
  const dzBottom = dzTop + camera.deadZone.h;
  if (targetY < dzTop) {
    nextY = targetY - camera.deadZone.y;
  } else if (targetY > dzBottom) {
    nextY = targetY - camera.deadZone.y - camera.deadZone.h;
  }

  camera.x += (nextX - camera.x) * camera.smooth;
  camera.y += (nextY - camera.y) * camera.smooth;

  const maxX = Math.max(0, stage.worldWidth - camera.w);
  const maxY = Math.max(0, stage.worldHeight - camera.h);
  camera.x = clamp(camera.x, 0, maxX);
  camera.y = clamp(camera.y, 0, maxY);
}

function applyCamera(context, camera) {
  context.translate(-camera.x, -camera.y);
}

export { createCamera, updateCamera, applyCamera };
