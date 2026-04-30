import Input from "./core/input.js";
import state from "./core/state.js";
import { applyCamera, createCamera, updateCamera } from "./core/camera.js";
import { createPlayer, renderPlayer, updatePlayer } from "./entities/player.js";
import {
  createEnemies,
  renderEnemies,
  updateEnemies,
} from "./entities/enemies.js";
import Detection from "./systems/detection.js";
import Lure from "./systems/lure.js";
import Checkpoint from "./systems/checkpoint.js";
import Hud from "./ui/hud.js";
import LureMenu from "./ui/lureMenu.js";
import {
  createStage,
  isGoalReached,
  renderStage,
} from "./stages/stageLoader.js";
import stages from "./data/stages.js";
import enemies from "./data/enemies.js";
import lures from "./data/lures.js";

const bgImage = new Image();
bgImage.src = "./assets/sprites/backgroundImage.png";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const fixedStep = 1 / 60;
const maxFrameTime = 0.25;

let accumulator = 0;
let lastTime = performance.now();
let fps = 0;
let lastAction = "";

Input.init();
Detection.init();
Hud.init(document.getElementById("hud"));
Lure.init(lures, { maxSwaps: 3 });
LureMenu.init(document.getElementById("hud"));

const stage = createStage(stages[0]);
const player = createPlayer(stage.spawn.x, stage.spawn.y);
const enemyList = createEnemies(enemies, stage.enemySpawns, stage.tileSize);
const camera = createCamera(canvas.width, canvas.height);
updateCamera(camera, player, stage);
Checkpoint.init(stage);

const deathState = {
  timer: 0,
  duration: 0.6,
};

const addPenalty = (action) => {
  const amount = Lure.getPenalty(action);
  if (amount > 0) {
    Detection.add(amount, action);
  }
};

player.onJump = () => addPenalty("jump");
player.onFall = () => addPenalty("fall");
player.onDoubleJump = () => addPenalty("doubleJump");
player.onDash = () => addPenalty("dash");
player.onMove = () => addPenalty("move");
player.enterGroundState = () => addPenalty("land");

Hud.setLure(Lure.getHudData());

function update(dt) {
  if (state.scene === "clear") {
    return;
  }

  if (deathState.timer > 0) {
    deathState.timer = Math.max(0, deathState.timer - dt);
    if (deathState.timer === 0) {
      Checkpoint.respawn(player);
      Detection.reset();
      Lure.swapsLeft = Lure.maxSwaps;
    }
    return;
  }

  updatePlayer(player, dt, stage.solids, Lure.getAbilityState());
  updateCamera(camera, player, stage);
  Checkpoint.update(player, dt);
  updateEnemies(
    enemyList,
    player,
    Detection.value,
    dt,
    (payload) => {
      if (state.scene !== "play") {
        return;
      }
      if (payload && payload.mode === "instakill") {
        Checkpoint.respawn(player);
        Detection.reset();
        Lure.swapsLeft = Lure.maxSwaps;
        deathState.timer = 0;
        return;
      }
      if (deathState.timer <= 0) {
        deathState.timer = deathState.duration;
      }
    },
    Lure.current ? Lure.current.id : null,
  );
  Detection.tickDecay(dt);
  Hud.setDetection(Detection.value);
  Hud.setLure(Lure.getHudData());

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

  if (bgImage.complete) {
    // 1. 가로 세로 비율(Aspect Ratio) 계산
    const aspectRatio = bgImage.height / bgImage.width;

    // 2. 가로를 캔버스에 맞추고, 세로는 비율에 맞춰 계산
    const targetWidth = canvas.width;
    const targetHeight = canvas.width * aspectRatio;

    // 3. 이미지 출력 (비율 유지)
    context.drawImage(bgImage, 0, 0, targetWidth, targetHeight);
  }

  renderStage(context, stage, camera);
  Checkpoint.render(context);
  renderEnemies(context, enemyList);
  renderPlayer(player, context);
  context.restore();

  if (deathState.timer > 0) {
    const alpha = Math.min(0.75, deathState.timer / deathState.duration);
    context.fillStyle = `rgba(120, 0, 0, ${alpha})`;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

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

  if (
    Input.justPressed("lureMenu") &&
    state.scene === "play" &&
    !state.paused
  ) {
    LureMenu.openMenu(Lure, state, Hud);
  }

  const menuHandled =
    state.scene === "lureMenu"
      ? LureMenu.update(fixedStep, Input, Lure, Hud, state)
      : false;

  if (!menuHandled && Input.justPressed("pause") && state.scene === "play") {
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
