// Lanternfin Lagoon — mouse and keyboard, translated into game verbs.
// Buttons drawn by the HUD are hit-tested here before any cast begins.

import { LINES, LURES, RODS, gearById, spotById } from "./species.js";
import { VIEW, saveGame, showToast } from "./state.js";
import { buttons } from "./hud.js";
import { beginCharge, castRange, clamp, releaseCast, tryHook } from "./fight.js";
import { playSound, setMuted, unlockAudio } from "./audio.js";

const GEAR_LISTS = { rod: RODS, lure: LURES, line: LINES };

export function attachInput(canvas, state, toLogical) {
  function updateMouse(event) {
    const pos = toLogical(event);
    state.mouse.x = pos.x;
    state.mouse.y = pos.y;
    const range = castRange(state);
    state.aimX = clamp(pos.x, range.min, range.max);
  }

  function buttonAt(x, y) {
    // Later buttons paint on top, so search back to front.
    for (let i = buttons.length - 1; i >= 0; i -= 1) {
      const btn = buttons[i];
      if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
        return btn;
      }
    }
    return null;
  }

  function pressDown() {
    unlockAudio();
    if (state.paused) return;
    const btn = buttonAt(state.mouse.x, state.mouse.y);
    if (btn) {
      handleButton(state, btn.id);
      return;
    }
    if (state.panel) return;
    if (state.mode === "bite" || state.mode === "waiting") {
      tryHook(state);
      return;
    }
    if (state.mode === "aim") beginCharge(state);
  }

  function pressUp() {
    if (state.mode === "charge") releaseCast(state);
  }

  canvas.addEventListener("mousemove", updateMouse);
  canvas.addEventListener("mousedown", (event) => {
    updateMouse(event);
    state.mouse.down = true;
    pressDown();
  });
  window.addEventListener("mouseup", () => {
    state.mouse.down = false;
    pressUp();
  });
  canvas.addEventListener("mouseleave", () => {
    state.mouse.down = false;
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === " " || key === "tab") event.preventDefault();
    if (event.repeat) {
      state.keys[key] = true;
      return;
    }
    state.keys[key] = true;
    unlockAudio();
    handleKey(state, key, pressDown);
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    state.keys[key] = false;
    if (key === " ") pressUp();
  });
}

function handleKey(state, key, pressDown) {
  switch (key) {
    case " ":
      if (!state.panel && !state.paused) pressDown();
      break;
    case "b":
      state.panel = state.panel === "shop" ? null : "shop";
      playSound("nibble");
      break;
    case "l":
    case "tab":
      state.panel = state.panel === "log" ? null : "log";
      playSound("nibble");
      break;
    case "h":
      state.panel = state.panel === "help" ? null : "help";
      break;
    case "escape":
      state.panel = null;
      break;
    case "m":
      state.muted = setMuted(!state.muted);
      showToast(state, state.muted ? "Sound off." : "Sound on.", "info", 1.4);
      break;
    case "p":
      state.paused = !state.paused;
      break;
    case "1":
      switchSpot(state, "reed");
      break;
    case "2":
      switchSpot(state, "pier");
      break;
    case "3":
      switchSpot(state, "moonpool");
      break;
    default:
      break;
  }
}

export function switchSpot(state, spotId) {
  if (state.mode === "fight" || state.mode === "casting") {
    showToast(state, "Finish this cast before moving spots.", "warn");
    return;
  }
  state.spotId = spotId;
  state.mode = "aim";
  state.bobber.visible = false;
  state.approaching = null;
  const spot = spotById(spotId);
  showToast(state, `${spot.name} — ${spot.depth}. ${spot.blurb}`, "info", 2.8);
  playSound("plop");
  saveGame(state);
}

export function handleButton(state, id) {
  if (id.startsWith("spot:")) {
    switchSpot(state, id.slice(5));
    return;
  }
  if (id === "panel:shop") {
    state.panel = state.panel === "shop" ? null : "shop";
    playSound("nibble");
    return;
  }
  if (id === "panel:log") {
    state.panel = state.panel === "log" ? null : "log";
    playSound("nibble");
    return;
  }
  if (id === "panel:close") {
    state.panel = null;
    playSound("nibble");
    return;
  }
  if (id.startsWith("buy:")) {
    const [, section, itemId] = id.split(":");
    buyOrEquip(state, section, itemId);
  }
}

function buyOrEquip(state, section, itemId) {
  const item = gearById(GEAR_LISTS[section], itemId);
  const owned = state.owned[section].includes(itemId);
  if (!owned) {
    if (state.coins < item.price) {
      showToast(state, `${item.name} costs 🪙 ${item.price} — catch a few more first.`, "warn");
      playSound("denied");
      return;
    }
    state.coins -= item.price;
    state.owned[section].push(itemId);
    showToast(state, `Bought the ${item.name}!`, "good");
    playSound("buy");
  } else {
    playSound("coin");
  }
  state.gear[section] = itemId;
  saveGame(state);
}

export function logicalPosition(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.w, rect.height / VIEW.h);
  const offsetX = (rect.width - VIEW.w * scale) / 2;
  const offsetY = (rect.height - VIEW.h * scale) / 2;
  return {
    x: (event.clientX - rect.left - offsetX) / scale,
    y: (event.clientY - rect.top - offsetY) / scale,
  };
}
