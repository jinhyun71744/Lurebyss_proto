const ACTION_MAP = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  jump: ["Space", "KeyW", "ArrowUp"],
  down: ["KeyS", "ArrowDown"],
  dash: ["ShiftLeft", "ShiftRight"],
  lureMenu: ["KeyQ"],
  confirm: ["Enter"],
  codex: ["Tab"],
  pause: ["Escape"],
  interact: ["KeyE"],
};

const actionCounts = Object.keys(ACTION_MAP).reduce((acc, action) => {
  acc[action] = 0;
  return acc;
}, {});

const justPressed = new Set();
const codeToActions = Object.entries(ACTION_MAP).reduce(
  (acc, [action, codes]) => {
    codes.forEach((code) => {
      if (!acc[code]) {
        acc[code] = [];
      }
      acc[code].push(action);
    });
    return acc;
  },
  {},
);

let initialized = false;

function resetAll() {
  Object.keys(actionCounts).forEach((action) => {
    actionCounts[action] = 0;
  });
  justPressed.clear();
}

const Input = {
  init() {
    if (initialized) {
      return;
    }
    initialized = true;

    window.addEventListener("keydown", (event) => {
      const actions = codeToActions[event.code];
      if (!actions) {
        return;
      }
      event.preventDefault();
      if (event.repeat) {
        return;
      }
      actions.forEach((action) => {
        const wasDown = actionCounts[action] > 0;
        actionCounts[action] += 1;
        if (!wasDown) {
          justPressed.add(action);
        }
      });
    });

    window.addEventListener("keyup", (event) => {
      const actions = codeToActions[event.code];
      if (!actions) {
        return;
      }
      event.preventDefault();
      actions.forEach((action) => {
        actionCounts[action] = Math.max(0, actionCounts[action] - 1);
      });
    });

    window.addEventListener("blur", resetAll);
  },

  isDown(action) {
    return actionCounts[action] > 0;
  },

  justPressed(action) {
    return justPressed.has(action);
  },

  update() {
    justPressed.clear();
  },

  getDebugState() {
    return {
      down: Object.keys(actionCounts).filter(
        (action) => actionCounts[action] > 0,
      ),
      justPressed: Array.from(justPressed),
    };
  },
};

export default Input;
