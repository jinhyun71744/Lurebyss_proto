const LureMenu = {
  initialized: false,
  open: false,
  selectedIndex: 0,
  messageTimer: 0,
  elements: {},
  items: [],
  container: null,
  stateRef: null,
  lureRef: null,
  hudRef: null,

  init(container) {
    if (this.initialized || !container) {
      return;
    }
    this.initialized = true;
    this.container = container;

    const root = document.createElement("div");
    root.className = "lure-menu";
    root.style.display = "none";

    const panel = document.createElement("div");
    panel.className = "lure-menu__panel";

    const title = document.createElement("div");
    title.className = "lure-menu__title";
    title.textContent = "Lure Swap";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "lure-menu__close";
    closeButton.setAttribute("aria-label", "Close lure menu");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => {
      if (this.open) {
        this.closeMenu();
      }
    });

    const swaps = document.createElement("div");
    swaps.className = "lure-menu__swaps";

    const grid = document.createElement("div");
    grid.className = "lure-menu__grid";

    const message = document.createElement("div");
    message.className = "lure-menu__message";

    const hint = document.createElement("div");
    hint.className = "lure-menu__hint";
    hint.textContent = "Arrows: select  Enter: equip  Esc: cancel";

    panel.appendChild(title);
    panel.appendChild(closeButton);
    panel.appendChild(swaps);
    panel.appendChild(grid);
    panel.appendChild(message);
    panel.appendChild(hint);
    root.appendChild(panel);
    container.appendChild(root);

    this.elements = { root, grid, swaps, message, closeButton };
  },

  openMenu(lure, state, hud) {
    if (!this.initialized) {
      return;
    }
    this.open = true;
    this.selectedIndex = 0;
    this.elements.root.style.display = "flex";
    if (this.container) {
      this.container.classList.add("is-interactive");
    }
    state.scene = "lureMenu";
    state.paused = true;
    this.stateRef = state;
    this.lureRef = lure;
    this.hudRef = hud;
    this.buildGrid(lure);
    this.render(lure, hud);
  },

  closeMenu(state) {
    if (!this.initialized) {
      return;
    }
    const nextState = state || this.stateRef;
    this.open = false;
    this.elements.root.style.display = "none";
    if (this.container) {
      this.container.classList.remove("is-interactive");
    }
    if (nextState) {
      nextState.scene = "play";
      nextState.paused = false;
    }
    this.messageTimer = 0;
    this.elements.message.textContent = "";
    this.stateRef = null;
    this.lureRef = null;
    this.hudRef = null;
  },

  buildGrid(lure) {
    this.items = [];
    this.elements.grid.innerHTML = "";
    lure.inventory.forEach((id, index) => {
      const data = lure.getById(id);
      if (!data) {
        return;
      }
      const card = document.createElement("button");
      card.type = "button";
      card.className = "lure-menu__item";
      card.setAttribute("data-lure", id);

      const swatch = document.createElement("span");
      swatch.className = "lure-menu__swatch";
      swatch.style.background = data.color || "#7ec8ff";

      const name = document.createElement("span");
      name.className = "lure-menu__name";
      name.textContent = data.name || id;

      card.appendChild(swatch);
      card.appendChild(name);
      this.elements.grid.appendChild(card);
      card.addEventListener("click", (event) => {
        event.preventDefault();
        if (card.disabled) {
          return;
        }
        this.selectedIndex = index;
        this.equipSelected();
        this.render(lure);
      });
      this.items.push({
        id,
        card,
        swatch,
        name,
        color: data.color || "#7ec8ff",
      });
    });
  },

  equipSelected() {
    const lure = this.lureRef;
    const hud = this.hudRef;
    if (!lure || !hud) {
      return;
    }
    const selected = this.items[this.selectedIndex];
    if (!selected) {
      return;
    }
    const result = lure.equip(selected.id);
    if (!result.ok && result.reason === "no_swaps") {
      this.setMessage("No swaps left");
    } else if (!result.ok && result.reason === "same") {
      this.setMessage("Already equipped");
    } else if (result.ok) {
      this.setMessage("Equipped");
      hud.setLure(lure.getHudData());
    }
  },

  setMessage(text) {
    this.elements.message.textContent = text || "";
    this.messageTimer = text ? 1.4 : 0;
  },

  update(dt, input, lure, hud, state) {
    if (!this.open) {
      return false;
    }

    if (input.justPressed("pause")) {
      this.closeMenu(state);
      return true;
    }

    if (input.justPressed("left")) {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
    }
    if (input.justPressed("right")) {
      this.selectedIndex = Math.min(
        this.items.length - 1,
        this.selectedIndex + 1,
      );
    }

    if (input.justPressed("confirm")) {
      this.equipSelected();
    }

    if (this.messageTimer > 0) {
      this.messageTimer = Math.max(0, this.messageTimer - dt);
      if (this.messageTimer === 0) {
        this.setMessage("");
      }
    }

    this.render(lure, hud);
    return false;
  },

  render(lure) {
    const swapsLeft = lure.swapsLeft;
    const maxSwaps = lure.maxSwaps;
    this.elements.swaps.textContent = `Swaps ${swapsLeft}/${maxSwaps}`;

    this.items.forEach((item, index) => {
      const isSelected = index === this.selectedIndex;
      const isEquipped = lure.current && lure.current.id === item.id;
      const isLocked = swapsLeft <= 0 && !isEquipped;
      item.card.classList.toggle("is-selected", isSelected);
      item.card.classList.toggle("is-equipped", isEquipped);
      item.card.classList.toggle("is-locked", isLocked);
      item.card.disabled = isLocked;
      if (isSelected) {
        item.card.style.borderColor = item.color;
        item.card.style.boxShadow = `0 0 0 1px ${item.color} inset`;
      } else {
        item.card.style.borderColor = "";
        item.card.style.boxShadow = "";
      }
    });
  },
};

export default LureMenu;
