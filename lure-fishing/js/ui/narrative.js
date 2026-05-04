const Narrative = {
  initialized: false,
  container: null,
  toastRoot: null,
  overlay: {},
  menu: {},
  saveIndicator: null,
  sequenceActive: false,
  sequencePages: [],
  sequenceIndex: 0,
  allowSkip: false,
  stateRef: null,
  onComplete: null,
  onSkip: null,
  menuOpen: false,
  startHandlers: null,

  init(container) {
    if (this.initialized || !container) {
      return;
    }
    this.initialized = true;
    this.container = container;

    const toastRoot = document.createElement("div");
    toastRoot.className = "toast-root";
    container.appendChild(toastRoot);
    this.toastRoot = toastRoot;

    const overlayRoot = document.createElement("div");
    overlayRoot.className = "narrative-overlay";
    overlayRoot.style.display = "none";

    const overlayPanel = document.createElement("div");
    overlayPanel.className = "narrative-panel";

    const overlayText = document.createElement("div");
    overlayText.className = "narrative-text";

    const overlayControls = document.createElement("div");
    overlayControls.className = "narrative-controls";

    const overlayHint = document.createElement("div");
    overlayHint.className = "narrative-hint";
    overlayHint.textContent = "Enter: next  Esc: skip";

    const overlayButtons = document.createElement("div");
    overlayButtons.className = "narrative-buttons";

    const nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.className = "narrative-button";
    nextButton.textContent = "Next";
    nextButton.addEventListener("click", () => {
      this.nextPage();
    });

    const skipButton = document.createElement("button");
    skipButton.type = "button";
    skipButton.className = "narrative-button is-secondary";
    skipButton.textContent = "Skip";
    skipButton.addEventListener("click", () => {
      this.skipSequence();
    });

    overlayButtons.appendChild(nextButton);
    overlayButtons.appendChild(skipButton);
    overlayControls.appendChild(overlayHint);
    overlayControls.appendChild(overlayButtons);

    overlayPanel.appendChild(overlayText);
    overlayPanel.appendChild(overlayControls);
    overlayRoot.appendChild(overlayPanel);
    container.appendChild(overlayRoot);

    const menuRoot = document.createElement("div");
    menuRoot.className = "title-screen";
    menuRoot.style.display = "none";

    const menuPanel = document.createElement("div");
    menuPanel.className = "title-panel";

    const menuTitle = document.createElement("div");
    menuTitle.className = "title-title";
    menuTitle.textContent = "Lure Fishing";

    const menuSubtitle = document.createElement("div");
    menuSubtitle.className = "title-subtitle";
    menuSubtitle.textContent = "A descent into the current.";

    const menuActions = document.createElement("div");
    menuActions.className = "title-actions";

    const continueButton = document.createElement("button");
    continueButton.type = "button";
    continueButton.className = "title-button";
    continueButton.textContent = "Continue";
    continueButton.addEventListener("click", () => {
      const handlers = this.startHandlers;

      if (handlers && handlers.onContinue) {
        this.hideStartMenu();
        handlers.onContinue();
      }
    });

    const newButton = document.createElement("button");
    newButton.type = "button";
    newButton.className = "title-button is-primary";
    newButton.textContent = "New Game";
    newButton.addEventListener("click", () => {
      const handlers = this.startHandlers;

      if (handlers && handlers.onNew) {
        this.hideStartMenu();
        handlers.onNew();
      }
    });

    menuActions.appendChild(continueButton);
    menuActions.appendChild(newButton);
    menuPanel.appendChild(menuTitle);
    menuPanel.appendChild(menuSubtitle);
    menuPanel.appendChild(menuActions);
    menuRoot.appendChild(menuPanel);
    container.appendChild(menuRoot);

    const saveIndicator = document.createElement("div");
    saveIndicator.className = "save-indicator";
    saveIndicator.textContent = "Saved";
    container.appendChild(saveIndicator);

    this.overlay = {
      root: overlayRoot,
      text: overlayText,
      hint: overlayHint,
      nextButton,
      skipButton,
    };

    this.menu = {
      root: menuRoot,
      continueButton,
      newButton,
    };

    this.saveIndicator = saveIndicator;
  },

  setInteractive(active) {
    if (!this.container) {
      return;
    }
    if (active) {
      this.container.classList.add("is-interactive");
    } else {
      this.container.classList.remove("is-interactive");
    }
  },

  updateInteractive() {
    this.setInteractive(this.sequenceActive || this.menuOpen);
  },

  openSequence(pages, state, options = {}) {
    if (!this.initialized) {
      return;
    }
    this.sequencePages = Array.isArray(pages) ? pages.slice() : [];
    this.sequenceIndex = 0;
    this.sequenceActive = true;
    this.allowSkip = Boolean(options.allowSkip);
    this.onComplete =
      typeof options.onComplete === "function" ? options.onComplete : null;
    this.onSkip = typeof options.onSkip === "function" ? options.onSkip : null;
    this.stateRef = state || null;
    if (this.stateRef) {
      this.stateRef.scene = "narrative";
      this.stateRef.paused = true;
    }
    this.overlay.root.style.display = "flex";
    this.renderPage();
    this.updateInteractive();
  },

  closeSequence() {
    this.sequenceActive = false;
    this.sequencePages = [];
    this.sequenceIndex = 0;
    this.allowSkip = false;
    this.onComplete = null;
    this.onSkip = null;
    this.overlay.root.style.display = "none";
    if (this.stateRef) {
      this.stateRef.scene = "play";
      this.stateRef.paused = false;
    }
    this.stateRef = null;
    this.updateInteractive();
  },

  renderPage() {
    const text = this.sequencePages[this.sequenceIndex] || "";
    this.overlay.text.textContent = text;
    this.overlay.hint.textContent = this.allowSkip
      ? "Enter: next  Esc: skip"
      : "Enter: next";
    this.overlay.skipButton.style.display = this.allowSkip
      ? "inline-flex"
      : "none";
  },

  nextPage() {
    if (!this.sequenceActive) {
      return;
    }
    if (this.sequenceIndex < this.sequencePages.length - 1) {
      this.sequenceIndex += 1;
      this.renderPage();
      return;
    }
    const onComplete = this.onComplete;
    this.closeSequence();
    if (onComplete) {
      onComplete();
    }
  },

  skipSequence() {
    if (!this.sequenceActive || !this.allowSkip) {
      return;
    }
    const onSkip = this.onSkip;
    const onComplete = this.onComplete;
    this.closeSequence();
    if (onSkip) {
      onSkip();
    } else if (onComplete) {
      onComplete();
    }
  },

  update(input) {
    if (!this.sequenceActive) {
      return false;
    }
    if (input.justPressed("confirm")) {
      this.nextPage();
      return true;
    }
    if (this.allowSkip && input.justPressed("pause")) {
      this.skipSequence();
      return true;
    }
    return true;
  },

  showStartMenu({ canContinue, onContinue, onNew, state }) {
    if (!this.initialized) {
      return;
    }
    this.menuOpen = true;
    this.startHandlers = { onContinue, onNew };
    this.menu.root.style.display = "flex";
    this.menu.continueButton.disabled = !canContinue;
    this.menu.continueButton.style.opacity = canContinue ? "1" : "0.45";
    if (state) {
      state.scene = "title";
      state.paused = true;
    }
    this.updateInteractive();
  },

  hideStartMenu() {
    if (!this.initialized) {
      return;
    }
    this.menuOpen = false;
    this.menu.root.style.display = "none";
    this.startHandlers = null;
    this.updateInteractive();
  },

  showSave() {
    if (!this.initialized || !this.saveIndicator) {
      return;
    }
    this.saveIndicator.classList.add("is-visible");
    clearTimeout(this.saveIndicator._timer);
    this.saveIndicator._timer = setTimeout(() => {
      this.saveIndicator.classList.remove("is-visible");
    }, 1000);
  },

  playIntro(state, options = {}) {
    const pages = [
      "A fisher vanished beneath the surface.",
      "A lure woke with a borrowed will.",
      "The current calls. You answer.",
    ];
    this.openSequence(pages, state, {
      allowSkip: true,
      onComplete: options.onComplete,
    });
  },

  playBiomeTransition(biome, state, options = {}) {
    let pages = ["The current shifts."];
    if (biome === "freshwater") {
      pages = ["Freshwater. A quiet descent begins."];
    } else if (biome === "sea") {
      pages = ["Open sea. The light thins."];
    } else if (biome === "deepsea") {
      pages = ["Deepsea. Sound travels farther than light."];
    }
    this.openSequence(pages, state, {
      allowSkip: true,
      onComplete: options.onComplete,
    });
  },

  playPickupFlavor(lureId, lureData) {
    if (!lureId) {
      return;
    }
    const text =
      lureData && lureData.flavor ? lureData.flavor : `New lure: ${lureId}`;
    this.toast(text);
  },

  toast(message) {
    if (!this.initialized || !this.toastRoot) {
      return;
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    this.toastRoot.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add("is-visible");
    });

    setTimeout(() => {
      toast.classList.remove("is-visible");
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3000);
  },
};

export default Narrative;
