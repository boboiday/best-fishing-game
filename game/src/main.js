// Lanternfin Lagoon — entry point: canvas, loop, and wiring.
// A complete little fishing game: cast, wait, hook, fight, sell,
// upgrade, and chase the day's goal as the light changes.

import { VIEW, advanceClock, createState, loadGame, updateAmbient } from "./state.js";
import { updateCast, updateFight, updateWaiting } from "./fight.js";
import { drawScene } from "./render.js";
import { drawHud } from "./hud.js";
import { attachInput, logicalPosition } from "./input.js";
import { applyShotFromUrl } from "./shots.js";

const canvas = document.getElementById("lagoon");
const ctx = canvas.getContext("2d");

const state = createState();
const shot = applyShotFromUrl(state);
if (!shot) {
  loadGame(state);
  state.phase = state.hour >= 17 && state.hour < 20 ? "dusk" : state.phase;
}

attachInput(canvas, state, (event) => logicalPosition(canvas, event));

function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function drawFrame() {
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  const offsetX = (canvas.width - VIEW.w * scale) / 2;
  const offsetY = (canvas.height - VIEW.h * scale) / 2;
  // Letterbox in deep lagoon blue so the frame always reads whole.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0a1830";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.w, VIEW.h);
  ctx.clip();
  drawScene(ctx, state);
  drawHud(ctx, state);
  ctx.restore();
}

let lastTimestamp = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!state.paused && !state.frozen) {
    state.time += dt;
    advanceClock(state, dt);
    updateCast(state, dt);
    updateWaiting(state, dt);
    updateFight(state, dt, now);
    updateAmbient(state, dt);
  }
  drawFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// A tiny handle for curious anglers in the console.
window.lanternfin = { state, version: "1.0.0" };
