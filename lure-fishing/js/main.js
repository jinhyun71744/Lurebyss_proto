import Input from "./core/input.js";
import state from "./core/state.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const fixedStep = 1 / 60;
const maxFrameTime = 0.25;

let accumulator = 0;
let lastTime = performance.now();
let fps = 0;
let lastAction = "";

Input.init();

function update(dt) {
  void dt;
}

function render(context) {
  context.fillStyle = "#000";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const debug = Input.getDebugState();
  context.fillStyle = "#e6e6e6";
  context.font = "14px monospace";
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

  if (Input.justPressed("pause")) {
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
