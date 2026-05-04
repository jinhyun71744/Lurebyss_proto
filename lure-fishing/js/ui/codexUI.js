function formatName(id) {
  if (!id) {
    return "Unknown";
  }
  return id
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const CodexUI = {
  initialized: false,
  open: false,
  activeTab: "enemies",
  selectedIndex: 0,
  data: { enemies: [], lures: [] },
  elements: {},
  stateRef: null,
  codexRef: null,
  container: null,

  init(container, data = {}) {
    if (this.initialized || !container) {
      return;
    }
    this.initialized = true;
    this.container = container;
    this.data = {
      enemies: Array.isArray(data.enemies) ? data.enemies : [],
      lures: Array.isArray(data.lures) ? data.lures : [],
    };

    const root = document.createElement("div");
    root.className = "codex";
    root.style.display = "none";

    const panel = document.createElement("div");
    panel.className = "codex__panel";

    const header = document.createElement("div");
    header.className = "codex__header";

    const title = document.createElement("div");
    title.className = "codex__title";
    title.textContent = "Codex";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "codex__close";
    closeButton.setAttribute("aria-label", "Close codex");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => {
      if (this.open) {
        this.close();
      }
    });

    header.appendChild(title);
    header.appendChild(closeButton);

    const tabs = document.createElement("div");
    tabs.className = "codex__tabs";

    const tabEnemies = document.createElement("button");
    tabEnemies.type = "button";
    tabEnemies.className = "codex__tab";
    tabEnemies.textContent = "Enemies";
    tabEnemies.addEventListener("click", () => {
      this.setTab("enemies");
    });

    const tabLures = document.createElement("button");
    tabLures.type = "button";
    tabLures.className = "codex__tab";
    tabLures.textContent = "Lures";
    tabLures.addEventListener("click", () => {
      this.setTab("lures");
    });

    tabs.appendChild(tabEnemies);
    tabs.appendChild(tabLures);

    const content = document.createElement("div");
    content.className = "codex__content";

    const grid = document.createElement("div");
    grid.className = "codex__grid";

    const detail = document.createElement("div");
    detail.className = "codex__detail";

    content.appendChild(grid);
    content.appendChild(detail);

    panel.appendChild(header);
    panel.appendChild(tabs);
    panel.appendChild(content);
    root.appendChild(panel);
    container.appendChild(root);

    this.elements = {
      root,
      grid,
      detail,
      tabEnemies,
      tabLures,
    };
  },

  setTab(tab) {
    this.activeTab = tab;
    this.selectedIndex = 0;
    if (this.codexRef) {
      this.render(this.codexRef);
    }
  },

  openCodex(codex, state) {
    if (!this.initialized) {
      return;
    }
    this.open = true;
    this.stateRef = state;
    this.codexRef = codex;
    this.elements.root.style.display = "flex";
    if (this.container) {
      this.container.classList.add("is-interactive");
    }
    state.scene = "codex";
    state.paused = true;
    this.render(codex);
  },

  close(state) {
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
    this.stateRef = null;
    this.codexRef = null;
  },

  update(input, codex, state) {
    if (!this.open) {
      return false;
    }
    this.codexRef = codex;
    if (input.justPressed("codex") || input.justPressed("pause")) {
      this.close(state);
      return true;
    }
    if (input.justPressed("left")) {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
    }
    if (input.justPressed("right")) {
      const list = this.getList();
      this.selectedIndex = Math.min(list.length - 1, this.selectedIndex + 1);
    }
    this.render(codex);
    return true;
  },

  getList() {
    return this.activeTab === "enemies" ? this.data.enemies : this.data.lures;
  },

  render(codex) {
    const list = this.getList();
    const known = this.activeTab === "enemies" ? codex.enemies : codex.lures;

    this.elements.tabEnemies.classList.toggle(
      "is-active",
      this.activeTab === "enemies",
    );
    this.elements.tabLures.classList.toggle(
      "is-active",
      this.activeTab === "lures",
    );

    this.elements.grid.innerHTML = "";
    list.forEach((entry, index) => {
      const id = entry.id;
      const knownEntry = known.has(id);
      const card = document.createElement("div");
      card.className = "codex__card";
      if (!knownEntry) {
        card.classList.add("is-unknown");
      }
      if (index === this.selectedIndex) {
        card.classList.add("is-selected");
      }
      card.textContent = knownEntry ? formatName(entry.name || id) : "???";
      this.elements.grid.appendChild(card);
    });

    const selected = list[this.selectedIndex];
    if (!selected) {
      this.elements.detail.textContent = "";
      return;
    }

    const selectedKnown = known.has(selected.id);
    if (!selectedKnown) {
      this.elements.detail.textContent = "Unidentified entry.";
      return;
    }

    let detailText = formatName(selected.name || selected.id);
    if (this.activeTab === "enemies") {
      detailText += `\nType: ${selected.type || "unknown"}`;
      if (typeof selected.threshold === "number") {
        detailText += `\nThreshold: ${selected.threshold}`;
      }
    } else {
      if (selected.ability) {
        detailText += `\nAbility: ${selected.ability}`;
      }
      if (selected.penalty) {
        detailText += `\nPenalty: ${Object.keys(selected.penalty).join(", ")}`;
      }
    }

    this.elements.detail.textContent = detailText;
  },
};

export default CodexUI;
