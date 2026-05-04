import Input from "./core/input.js";
import state from "./core/state.js";
import { applyCamera, createCamera, updateCamera } from "./core/camera.js";
import { createPlayer, renderPlayer, updatePlayer } from "./entities/player.js";
import {
  createEnemies,
  renderEnemies,
  updateEnemies,
} from "./entities/enemies.js";
import Items from "./entities/items.js";
import Detection from "./systems/detection.js";
import Lure from "./systems/lure.js";
import Checkpoint from "./systems/checkpoint.js";
import Codex from "./systems/codex.js";
import Save from "./systems/save.js";
import Hud from "./ui/hud.js";
import LureMenu from "./ui/lureMenu.js";
import CodexUI from "./ui/codexUI.js";
import Narrative from "./ui/narrative.js";
import {
  createStage,
  isGoalReached,
  hasTileInRect,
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
Narrative.init(document.getElementById("hud"));
Codex.init({ onNewEntry: (message) => Narrative.toast(message) });
CodexUI.init(document.getElementById("hud"), { enemies, lures });
const camera = createCamera(canvas.width, canvas.height);

let stageIndex = 0;
let stage = null;
let player = null;
let enemyList = [];
let lastBiome = null;

const deathState = {
  timer: 0,
  duration: 0.6,
};

const metalPenaltyRate = 6;
let lastLureId = null;

const getSuppressionState = (playerRect, abilityState) => {
  if (!player || !stage) {
    return false;
  }
  const inSeaweed = hasTileInRect(stage, playerRect, "~");
  return player.hidden || (inSeaweed && !abilityState.noGravity);
};

const emitDetectionPulse = (action, amount) => {
  if (!player || !stage || !Array.isArray(enemyList)) {
    return;
  }
  const lure = Lure.current;
  if (!lure && typeof amount !== "number") {
    return;
  }
  const abilityState = Lure.getAbilityState();
  const playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };
  const suppress = getSuppressionState(playerRect, abilityState);
  Detection.pulse(enemyList, player, action, lure, stage, {
    amount,
    suppress,
  });
};

const addPenalty = (action) => {
  emitDetectionPulse(action);
};

function bindPlayerSignals(targetPlayer) {
  targetPlayer.onJump = () => addPenalty("jump");
  targetPlayer.onFall = () => addPenalty("fall");
  targetPlayer.onDoubleJump = () => addPenalty("doubleJump");
  targetPlayer.onDash = () => addPenalty("dash");
  targetPlayer.onMove = () => addPenalty("move");
  targetPlayer.enterGroundState = () => addPenalty("land");
}

function resetSwapsForStage(stageData) {
  if (stageData && stageData.forcedLure) {
    Lure.equip(stageData.forcedLure, { force: true });
    Lure.swapsLeft = 0;
    return;
  }
  Lure.swapsLeft = Lure.maxSwaps;
}

function applyLureState(stageData, saveData) {
  if (stageData && stageData.forcedLure) {
    Lure.equip(stageData.forcedLure, { force: true });
    Lure.swapsLeft = 0;
    return;
  }

  if (saveData && saveData.currentLure) {
    Lure.equip(saveData.currentLure, { force: true });
  }

  if (saveData && typeof saveData.swapsLeft === "number") {
    Lure.swapsLeft = Math.max(0, saveData.swapsLeft);
  } else {
    Lure.swapsLeft = Lure.maxSwaps;
  }
}

function loadStageByIndex(index, options = {}) {
  const stageData = stages[index];
  if (!stageData) {
    return false;
  }

  stageIndex = index;
  stage = createStage(stageData);
  player = createPlayer(stage.spawn.x, stage.spawn.y);
  bindPlayerSignals(player);
  enemyList = createEnemies(enemies, stage.enemySpawns, stage.tileSize);
  if (options.resetDetection !== false) {
    Detection.reset(enemyList);
  }
  Checkpoint.init(stage);
  Items.init(stage);
  updateCamera(camera, player, stage);

  deathState.timer = 0;

  applyLureState(stageData, options.saveData);

  if (typeof options.checkpointIndex === "number") {
    Checkpoint.setActiveIndex(options.checkpointIndex);
    Checkpoint.respawn(player);
  }

  Hud.setLure(Lure.getHudData());
  Hud.setDetection(Detection.getMax(enemyList));
  lastLureId = null;

  if (options.setPlayState !== false) {
    state.scene = "play";
    state.paused = false;
  }

  const nextBiome = stage.biome;
  if (options.showTransition && lastBiome && lastBiome !== nextBiome) {
    Narrative.playBiomeTransition(stage.biome, state);
  }
  lastBiome = nextBiome;
  return true;
}

function buildSavePayload() {
  if (!stage) {
    return null;
  }
  return {
    stageId: stage.id,
    checkpointIndex: Checkpoint.getActiveIndex(),
    swapsLeft: Lure.swapsLeft,
    currentLure: Lure.current ? Lure.current.id : null,
    codex: Codex.getSnapshot(),
  };
}

function saveGame() {
  const payload = buildSavePayload();
  if (!payload) {
    return;
  }
  Save.write(payload);
  Narrative.showSave();
}

function startNewGame() {
  Save.clear();
  lastBiome = null;
  loadStageByIndex(0, { resetDetection: true, showTransition: false });
  Narrative.playIntro(state);
}

function startFromSave(saveData) {
  if (!saveData || typeof saveData !== "object") {
    startNewGame();
    return;
  }
  const index = stages.findIndex((entry) => entry.id === saveData.stageId);
  if (index < 0) {
    startNewGame();
    return;
  }
  if (saveData.codex) {
    Codex.applyState(saveData.codex);
  }
  loadStageByIndex(index, {
    saveData,
    checkpointIndex: saveData.checkpointIndex,
    resetDetection: true,
    showTransition: false,
  });
}

function advanceStage() {
  const nextIndex = stageIndex + 1;
  if (nextIndex >= stages.length) {
    state.scene = "play";
    state.paused = false;
    return;
  }
  loadStageByIndex(nextIndex, {
    resetDetection: true,
    showTransition: true,
  });
}

const initialSave = Save.load();
if (Save.has() && initialSave) {
  loadStageByIndex(0, {
    resetDetection: true,
    showTransition: false,
    setPlayState: false,
  });
  Narrative.showStartMenu({
    canContinue: true,
    onContinue: () => startFromSave(initialSave),
    onNew: () => startNewGame(),
    state,
  });
} else {
  startNewGame();
}

function triggerDeath(mode) {
  if (state.scene !== "play") {
    return;
  }
  if (mode === "instakill") {
    Checkpoint.respawn(player);
    Detection.reset(enemyList);
    resetSwapsForStage(stage);
    deathState.timer = 0;
    return;
  }
  if (deathState.timer <= 0) {
    deathState.timer = deathState.duration;
  }
}

function update(dt) {
  if (state.scene === "clear") {
    return;
  }

  if (deathState.timer > 0) {
    deathState.timer = Math.max(0, deathState.timer - dt);
    if (deathState.timer === 0) {
      Checkpoint.respawn(player);
      Detection.reset(enemyList);
      resetSwapsForStage(stage);
    }
    return;
  }

  const abilityState = Lure.getAbilityState();

  updatePlayer(player, dt, stage.solids, abilityState);
  updateCamera(camera, player, stage);
  Items.update(player, Input);
  const activatedIndex = Checkpoint.update(player, dt);
  if (activatedIndex !== null) {
    saveGame();
  }

  if (player.hidden && (Math.abs(player.vx) > 5 || Math.abs(player.vy) > 5)) {
    player.hidden = false;
  }

  const playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };
  const inSeaweed = hasTileInRect(stage, playerRect, "~");
  const inUrchin = hasTileInRect(stage, playerRect, "S");
  const suppress = player.hidden || (inSeaweed && !abilityState.noGravity);

  if (inUrchin) {
    triggerDeath("kill");
  }

  if (stage.biome === "deepsea" && Lure.current && Lure.current.metal) {
    Detection.pulse(enemyList, player, "metal", Lure.current, stage, {
      amount: metalPenaltyRate * dt,
      suppress,
    });
  }

  updateEnemies(
    enemyList,
    player,
    dt,
    (payload) => {
      if (payload && payload.mode === "instakill") {
        triggerDeath("instakill");
        return;
      }
      triggerDeath("kill");
    },
    Lure.current ? Lure.current.id : null,
    stage,
  );
  Detection.tick(enemyList, dt, { suppress });

  Hud.setDetection(Detection.getMax(enemyList));
  Hud.setLure(Lure.getHudData());

  if (Lure.current && lastLureId !== Lure.current.id) {
    const isNew = Codex.registerLure(Lure.current.id);
    if (isNew) {
      Narrative.playPickupFlavor(Lure.current.id, Lure.current);
    }
    if (stage.biome === "deepsea" && Lure.current.metal) {
      Narrative.toast("Metal lure is loud here");
    }
    lastLureId = Lure.current.id;
  }

  const viewRect = { x: camera.x, y: camera.y, w: camera.w, h: camera.h };
  enemyList.forEach((enemy) => {
    const enemyRect = { x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h };
    if (
      enemyRect.x < viewRect.x + viewRect.w &&
      enemyRect.x + enemyRect.w > viewRect.x &&
      enemyRect.y < viewRect.y + viewRect.h &&
      enemyRect.y + enemyRect.h > viewRect.y
    ) {
      Codex.registerEnemy(enemy.id);
    }
  });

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
  Items.render(context);
  renderEnemies(context, enemyList);
  renderPlayer(player, context);
  context.restore();

  if (stage.biome === "deepsea") {
    const cx = player.x - camera.x + player.w * 0.5;
    const cy = player.y - camera.y + player.h * 0.5;
    const radius = 140;

    context.save();
    context.fillStyle = "rgba(0, 0, 0, 0.7)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.globalCompositeOperation = "destination-out";
    const glow = context.createRadialGradient(cx, cy, 20, cx, cy, radius);
    glow.addColorStop(0, "rgba(0, 0, 0, 1)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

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
    context.fillStyle = "#e6e6e6";
    context.font = "14px monospace";
    context.fillText(
      "Press Enter to continue",
      canvas.width / 2,
      canvas.height / 2 + 28,
    );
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

  const narrativeHandled =
    state.scene === "narrative" ? Narrative.update(Input) : false;

  if (
    Input.justPressed("lureMenu") &&
    state.scene === "play" &&
    !state.paused
  ) {
    LureMenu.openMenu(Lure, state, Hud);
  }

  const shouldOpenCodex =
    Input.justPressed("codex") && state.scene === "play" && !state.paused;
  if (shouldOpenCodex) {
    CodexUI.openCodex(Codex.getState(), state);
  }

  const menuHandled =
    state.scene === "lureMenu"
      ? LureMenu.update(fixedStep, Input, Lure, Hud, state)
      : false;

  const codexHandled =
    state.scene === "codex" && !shouldOpenCodex
      ? CodexUI.update(Input, Codex.getState(), state)
      : false;

  if (state.scene === "clear" && Input.justPressed("confirm")) {
    advanceStage();
  }

  if (
    !menuHandled &&
    !codexHandled &&
    !narrativeHandled &&
    Input.justPressed("pause") &&
    state.scene === "play"
  ) {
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
