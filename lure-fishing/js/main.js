import Input from "./core/input.js";
import state from "./core/state.js";
import { applyCamera, createCamera, updateCamera } from "./core/camera.js";
import { createPlayer, renderPlayer, updatePlayer } from "./entities/player.js";
import {
  createStage,
  isGoalReached,
  renderStage,
} from "./stages/stageLoader.js";
import stages from "./data/stages.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const fixedStep = 1 / 60;
const maxFrameTime = 0.25;

let accumulator = 0;
let lastTime = performance.now();
let fps = 0;
let lastAction = "";

Input.init();

const stage = createStage(stages[0]);
const player = createPlayer(stage.spawn.x, stage.spawn.y);
const camera = createCamera(canvas.width, canvas.height);
updateCamera(camera, player, stage);

function update(dt) {
  if (state.scene === "clear") {
    return;
  }

  updatePlayer(player, dt, stage.solids);
  updateCamera(camera, player, stage);

  if (state.scene === "play" && isGoalReached(player, stage)) {
    state.scene = "clear";
    state.paused = true;
  }
}

function render(context) {
  context.fillStyle = "#191970";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.save();
  applyCamera(context, camera);
  renderStage(context, stage, camera);
  renderPlayer(player, context);
  context.restore();

  if (state.scene === "clear") {
    context.fillStyle = "rgba(0, 0, 0, 0.55)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#f5d76e";
    context.font = "28px monospace";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("STAGE CLEAR", canvas.width / 2, canvas.height / 2);
  }

  const debug = Input.getDebugState();
  context.fillStyle = "#e6e6e6";
  context.font = "14px monospace";
  context.textAlign = "left";
  context.textBaseline = "top";

  context.fillText(`FPS: ${fps.toFixed(1)}`, 8, 8);
  context.fillText(`Scene: ${state.scene}`, 8, 28);
  context.fillText(`Paused: ${state.paused ? "yes" : "no"}`, 8, 48);
  context.fillText(`Down: ${debug.down.join(", ") || "-"}`, 8, 68);
  context.fillText(`Pressed: ${debug.justPressed.join(", ") || "-"}`, 8, 88);
  context.fillText(`Last: ${lastAction || "-"}`, 8, 108);
}

function frame(now) {
  const delta = Math.min((now - lastTime) / 1000, maxFrameTime);
  lastTime = now;
  accumulator += delta;
  fps = delta > 0 ? 1 / delta : 0;

  const debug = Input.getDebugState();
  if (debug.justPressed.length > 0) {
    lastAction = debug.justPressed.join(", ");
    console.log("[input]", lastAction);
  }

  if (Input.justPressed("pause") && state.scene !== "clear") {
    state.paused = !state.paused;
  }

  while (accumulator >= fixedStep) {
    if (!state.paused) {
      update(fixedStep);
    }
    accumulator -= fixedStep;
  }

  render(ctx);
  Input.update();
  requestAnimationFrame(frame);
}

console.log("[boot] ok");
requestAnimationFrame(frame);
