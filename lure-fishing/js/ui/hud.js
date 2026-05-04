const COLORS = {
  low: "#6ad36a",
  mid: "#f2c94c",
  high: "#f26b5b",
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

const Hud = {
  initialized: false,
  elements: {},

  init(container) {
    if (this.initialized || !container) {
      return;
    }
    this.initialized = true;

    const root = document.createElement("div");
    root.className = "hud";

    const lure = document.createElement("div");
    lure.className = "hud-lure";

    const lureSwatch = document.createElement("img"); // span 대신 img 사용 가능
    lureSwatch.className = "hud-lure__swatch";

    const lureName = document.createElement("span");
    lureName.className = "hud-lure__name";

    const lureSwaps = document.createElement("span");
    lureSwaps.className = "hud-lure__swaps";

    lure.appendChild(lureSwatch);
    lure.appendChild(lureName);
    lure.appendChild(lureSwaps);

    const detection = document.createElement("div");
    detection.className = "hud-detection";

    const detectionBar = document.createElement("div");
    detectionBar.className = "hud-detection__bar";

    const detectionLabel = document.createElement("div");
    detectionLabel.className = "hud-detection__label";

    detection.appendChild(detectionBar);
    detection.appendChild(detectionLabel);

    root.appendChild(lure);
    root.appendChild(detection);
    container.appendChild(root);

    this.elements = {
      root,
      lureSwatch,
      lureName,
      lureSwaps,
      detectionBar,
      detectionLabel,
    };

    this.setLure({
      name: "Prototype Lure",
      color: "#7ec8ff",
      swapsLeft: 3,
      maxSwaps: 3,
    });
    this.setDetection(0);
    detection.style.display = "none";
  },

  setLure({ name, color, swapsLeft, maxSwaps, icon }) {
    if (!this.initialized) {
      return;
    }
    this.elements.lureName.textContent = name || "Unknown";

    if (icon) {
      this.elements.lureSwatch.src = icon;
      this.elements.lureSwatch.style.display = "block";
    }

    this.elements.lureSwatch.style.backgroundColor = color || "#7ec8ff";
    if (typeof swapsLeft === "number" && typeof maxSwaps === "number") {
      this.elements.lureSwaps.textContent = `${swapsLeft}/${maxSwaps}`;
    } else {
      this.elements.lureSwaps.textContent = "--/--";
    }
  },

  setDetection(value) {
    if (!this.initialized) {
      return;
    }
    const clamped = clamp(value, 0, 100);
    this.elements.detectionBar.style.width = `${clamped}%`;
    let color = COLORS.low;
    if (clamped >= 70) {
      color = COLORS.high;
    } else if (clamped >= 40) {
      color = COLORS.mid;
    }
    this.elements.detectionBar.style.background = color;
    this.elements.detectionLabel.textContent = `Detection ${Math.round(clamped)}%`;
  },
};

export default Hud;
