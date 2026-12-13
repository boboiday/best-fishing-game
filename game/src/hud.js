// Lanternfin Lagoon — HUD, log strip, shop and log panels, catch card.
// Panels stay at the edges so the water keeps the middle of the frame.
// Every clickable thing registers itself in `buttons` each frame.

import { LINES, LURES, RODS, SPOTS, speciesById, spotById, stars } from "./species.js";
import { PHASE_LABEL, VIEW, formatClock, goalDone, goalProgress, logSummary } from "./state.js";
import { roundRect } from "./render.js";
import { drawFishPortrait } from "./fish-art.js";
import { clamp, fightHint } from "./fight.js";

export const buttons = [];

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = `rgba(13,26,48,${alpha})`;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,214,150,0.5)";
  ctx.lineWidth = 1.8;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
  ctx.restore();
}

function text(ctx, value, x, y, size, colour = "#fff6e6", align = "left", weight = 700) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function addButton(id, x, y, w, h, label, options = {}) {
  buttons.push({ id, x, y, w, h, label, ...options });
}

function drawButton(ctx, state, btn) {
  const hover =
    state.mouse.x >= btn.x && state.mouse.x <= btn.x + btn.w &&
    state.mouse.y >= btn.y && state.mouse.y <= btn.y + btn.h;
  ctx.fillStyle = btn.active
    ? "#e8763a"
    : hover
      ? "rgba(255,214,150,0.34)"
      : "rgba(255,246,230,0.14)";
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.strokeStyle = btn.active ? "#ffd94e" : "rgba(255,214,150,0.55)";
  ctx.lineWidth = btn.active ? 2.4 : 1.4;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.stroke();
  text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, btn.fontSize || 17,
    btn.active ? "#ffffff" : "#fff6e6", "center", 800);
}

export function drawHud(ctx, state) {
  buttons.length = 0;
  drawTopBar(ctx, state);
  drawLogStrip(ctx, state);
  drawContextBar(ctx, state);
  if (state.mode === "fight" && state.fight) drawFightMeters(ctx, state);
  if (state.mode === "charge") drawChargeMeter(ctx, state);
  if (state.catchCard) drawCatchCard(ctx, state);
  if (state.toast) drawToast(ctx, state);
  if (state.panel === "shop") drawShopPanel(ctx, state);
  if (state.panel === "log") drawLogPanel(ctx, state);
  if (state.panel === "help") drawHelpPanel(ctx, state);
  if (state.paused) {
    ctx.fillStyle = "rgba(6,12,28,0.55)";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    text(ctx, "PAUSED", VIEW.w / 2, VIEW.h / 2 - 16, 54, "#fff6e6", "center", 900);
    text(ctx, "Press P to keep fishing", VIEW.w / 2, VIEW.h / 2 + 30, 22, "#ffd9a0", "center");
  }
  // Buttons paint last so panels never bury them.
  for (const btn of buttons) drawButton(ctx, state, btn);
}

function drawTopBar(ctx, state) {
  panel(ctx, 14, 12, 1252, 66, 0.78);
  text(ctx, "🎣 Lanternfin Lagoon", 30, 45, 27, "#ffd9a0", "left", 900);
  // Clock and phase.
  const phaseIcon = { dawn: "🌅", day: "☀️", dusk: "🌇", night: "🌙" }[state.phase];
  text(ctx, `${phaseIcon} ${formatClock(state.hour)} ${PHASE_LABEL[state.phase]}`, 356, 36, 21, "#ffffff", "left", 800);
  text(ctx, spotById(state.spotId).name, 356, 60, 16, "#a8d8f0", "left", 600);
  // Catches and coins: the big readable numbers.
  text(ctx, `🐟 ${state.log.length} caught`, 592, 45, 27, "#ffffff", "left", 900);
  text(ctx, `🪙 ${state.coins}`, 812, 45, 27, "#ffd94e", "left", 900);
  // Goal progress.
  const gx = 958;
  text(ctx, goalDone(state) ? "★ Goal done!" : `Goal: ${state.goal.label}`, gx, 30, 15, "#ffd9a0", "left", 700);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  roundRect(ctx, gx, 44, 188, 13, 7);
  ctx.fill();
  ctx.fillStyle = goalDone(state) ? "#8affd1" : "#ffb84e";
  roundRect(ctx, gx, 44, Math.max(10, 188 * goalProgress(state)), 13, 7);
  ctx.fill();
  text(ctx, `${state.dayEarned} / ${state.goal.target}`, gx + 196, 51, 15, "#ffffff", "left", 700);
}

function drawLogStrip(ctx, state) {
  // Bottom-left strip: the day's worth, always on screen.
  const recent = state.log.slice(-3).reverse();
  const h = 44 + Math.max(1, recent.length) * 30;
  panel(ctx, 14, VIEW.h - h - 46, 392, h, 0.8);
  text(ctx, "📒 Catch log", 30, VIEW.h - h - 24, 19, "#ffd9a0", "left", 900);
  text(ctx, `Day worth 🪙 ${state.dayEarned}`, 390, VIEW.h - h - 24, 18, "#ffd94e", "right", 900);
  if (recent.length === 0) {
    text(ctx, "Nothing yet — cast into the glow.", 30, VIEW.h - 66, 16, "#c8dcf0", "left", 600);
  }
  recent.forEach((entry, i) => {
    const y = VIEW.h - h + 12 + i * 30; // rows sit inside the strip, clear of the hint bar
    const species = speciesById(entry.speciesId);
    drawFishPortrait(ctx, species, 56, y, 15, state.time);
    text(ctx, entry.name, 92, y, 18, "#ffffff", "left", 800);
    text(ctx, `${entry.weight.toFixed(1)} kg`, 252, y, 16, "#a8d8f0", "left", 700);
    text(ctx, `🪙 ${entry.value}`, 390, y, 18, "#ffd94e", "right", 900);
  });
}

function drawContextBar(ctx, state) {
  // Spot switcher, top-left under the bar (hidden while a panel
  // is open so it never paints over the panel's edge).
  if (!state.panel) SPOTS.forEach((spot, i) => {
    addButton(`spot:${spot.id}`, 14 + i * 148, 88, 140, 40, spot.short, {
      active: state.spotId === spot.id,
      fontSize: 17,
    });
  });
  // Panel buttons, top-right.
  addButton("panel:shop", 1096, 88, 80, 40, "🛒 Shop", { active: state.panel === "shop" });
  addButton("panel:log", 1186, 88, 80, 40, "📒 Log", { active: state.panel === "log" });

  // Bottom hint line, clear of the log strip.
  panel(ctx, 420, VIEW.h - 42, 846, 32, 0.66);
  const hint = contextHint(state);
  text(ctx, hint, 843, VIEW.h - 25, 16.5, "#eaf4ff", "center", 650);
}

function contextHint(state) {
  if (state.panel) return "Click an item to buy / equip · B shop · L log · H help · M mute · P pause";
  switch (state.mode) {
    case "aim":
      return "Mouse aims · HOLD mouse/Space to charge · release to cast · B shop · L log · H help";
    case "charge":
      return "Release to cast — fuller bar, farther lure!";
    case "waiting":
      return "Watch the bobber… wait for the dip and the ! — clicking early scares it";
    case "bite":
      return "NOW! Click or press Space to hook!";
    case "fight":
      return "Hold mouse/Space to reel when it rests · A/D lean against the run";
    case "landed":
      return "Landed! Coins paid on the spot. Cast again when ready.";
    default:
      return "";
  }
}

function drawChargeMeter(ctx, state) {
  const x = 490;
  const y = 150;
  panel(ctx, x - 16, y - 34, 332, 66, 0.8);
  text(ctx, "CAST POWER", x + 150, y - 14, 16, "#ffd9a0", "center", 900);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x, y, 300, 18, 9);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + 300, 0);
  grad.addColorStop(0, "#8affd1");
  grad.addColorStop(0.65, "#ffd94e");
  grad.addColorStop(1, "#ff7a3c");
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, Math.max(12, 300 * state.charge), 18, 9);
  ctx.fill();
}

function drawFightMeters(ctx, state) {
  const fight = state.fight;
  const x = 806;
  const y = 178; // below the Shop/Log buttons so rarity stars stay uncovered
  panel(ctx, x - 18, y - 44, 440, 158, 0.85);
  text(ctx, `🎣 ${fight.species.name} · ${fight.weight.toFixed(1)} kg`, x, y - 22, 22, "#ffffff", "left", 900);
  text(ctx, stars(fight.species.rarity), x + 404, y - 22, 19, "#ffd94e", "right", 900);

  text(ctx, "TENSION", x, y + 8, 15, "#ffd9a0", "left", 900);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x + 92, y - 2, 312, 19, 9);
  ctx.fill();
  const t = clamp(fight.tension, 0, 1);
  ctx.fillStyle = t > 0.82 ? "#ff5a4e" : t > 0.58 ? "#ffb84e" : "#8affd1";
  roundRect(ctx, x + 92, y - 2, Math.max(12, 312 * t), 19, 9);
  ctx.fill();
  // Danger notch.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x + 92 + 312 * 0.86, y - 5, 3, 25);

  text(ctx, "STAMINA", x, y + 40, 15, "#ffd9a0", "left", 900);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x + 92, y + 30, 312, 15, 8);
  ctx.fill();
  ctx.fillStyle = "#6fc3ff";
  roundRect(ctx, x + 92, y + 30, Math.max(8, 312 * clamp(fight.stamina / fight.staminaMax, 0, 1)), 15, 8);
  ctx.fill();

  text(ctx, "DISTANCE", x, y + 68, 15, "#ffd9a0", "left", 900);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  roundRect(ctx, x + 92, y + 59, 312, 13, 7);
  ctx.fill();
  ctx.fillStyle = "#c89bff";
  roundRect(ctx, x + 92, y + 59, Math.max(8, 312 * clamp(fight.distance, 0, 1)), 13, 7);
  ctx.fill();

  const hint = fightHint(state);
  const urgent = fight.phase === "surge" || fight.phase === "telegraph";
  text(ctx, hint, x + 202, y + 96, 18.5, urgent ? "#ff9a8a" : "#8affd1", "center", 900);
}

function drawCatchCard(ctx, state) {
  const { entry } = state.catchCard;
  const species = speciesById(entry.speciesId);
  const w = 430;
  const h = 196;
  const x = (VIEW.w - w) / 2 + 130;
  const y = 168;
  panel(ctx, x, y, w, h, 0.92);
  text(ctx, entry.rarity >= 4 ? "✨ RARE CATCH! ✨" : "🎉 CAUGHT!", x + w / 2, y + 30, 25, "#ffd94e", "center", 900);
  drawFishPortrait(ctx, species, x + 118, y + 108, 46, state.time * 1.6);
  text(ctx, entry.name, x + 216, y + 76, 30, "#ffffff", "left", 900);
  text(ctx, stars(entry.rarity), x + 216, y + 106, 21, "#ffd94e", "left", 900);
  text(ctx, `${entry.weight.toFixed(1)} kg`, x + 216, y + 136, 22, "#a8d8f0", "left", 800);
  text(ctx, `+ 🪙 ${entry.value}`, x + 216, y + 166, 26, "#ffd94e", "left", 900);
  text(ctx, species.note, x + w / 2, y + h - 14, 15, "#c8dcf0", "center", 600);
}

function drawToast(ctx, state) {
  const { text: message, tone } = state.toast;
  ctx.font = "800 21px system-ui, sans-serif";
  const w = Math.min(860, ctx.measureText(message).width + 56);
  const x = (VIEW.w - w) / 2 + 90;
  const y = 96;
  panel(ctx, x, y, w, 48, 0.88);
  const colour = tone === "bad" ? "#ff9a8a" : tone === "warn" ? "#ffd94e" : "#8affd1";
  text(ctx, message, x + w / 2, y + 25, 21, colour, "center", 800);
}

const SHOP_SECTIONS = [
  { key: "rod", title: "🎣 Rods — cast farther, lean harder", items: RODS },
  { key: "lure", title: "🪱 Lures — more bites, rarer fish", items: LURES },
  { key: "line", title: "🧵 Lines — tension tolerance", items: LINES },
];

function drawShopPanel(ctx, state) {
  const x = 300;
  const y = 104;
  const w = 760;
  const h = 548;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, "🛒 Tackle Shop", x + 28, y + 36, 30, "#ffd9a0", "left", 900);
  text(ctx, `🪙 ${state.coins} coins`, x + w - 28, y + 36, 26, "#ffd94e", "right", 900);
  text(ctx, `Day worth 🪙 ${state.dayEarned} · ${state.log.length} fish caught`, x + 28, y + 66, 17, "#a8d8f0", "left", 700);
  addButton("panel:close", x + w - 104, y + h - 52, 80, 38, "Close ✕", { fontSize: 16 });

  let rowY = y + 92;
  for (const section of SHOP_SECTIONS) {
    text(ctx, section.title, x + 28, rowY + 12, 19, "#ffffff", "left", 900);
    rowY += 34;
    section.items.forEach((item, i) => {
      const bx = x + 24 + i * 242;
      const owned = state.owned[section.key].includes(item.id);
      const equipped = state.gear[section.key] === item.id;
      ctx.fillStyle = equipped ? "rgba(232,118,58,0.3)" : "rgba(255,246,230,0.09)";
      roundRect(ctx, bx, rowY, 230, 96, 12);
      ctx.fill();
      ctx.strokeStyle = equipped ? "#ffd94e" : "rgba(255,214,150,0.4)";
      ctx.lineWidth = equipped ? 2.4 : 1.3;
      roundRect(ctx, bx, rowY, 230, 96, 12);
      ctx.stroke();
      text(ctx, item.name, bx + 14, rowY + 20, 18, "#ffffff", "left", 900);
      wrapText(ctx, item.blurb, bx + 14, rowY + 42, 202, 14, "#c8dcf0");
      const label = equipped ? "✓ Equipped" : owned ? "Equip" : `Buy 🪙 ${item.price}`;
      addButton(`buy:${section.key}:${item.id}`, bx + 14, rowY + 66, 132, 26, label, {
        active: equipped,
        fontSize: 15,
      });
      if (!owned && state.coins < item.price) {
        text(ctx, "need more", bx + 218, rowY + 74, 13, "#ff9a8a", "right", 700);
      }
    });
    rowY += 112;
  }
  text(ctx, "Gear changes the cast, the bite, and how hard you can reel.",
    x + 28, y + h - 32, 14.5, "#a8d8f0", "left", 600);
}

function wrapText(ctx, value, x, y, maxWidth, size, colour) {
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  const words = value.split(" ");
  let line = "";
  let lineY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, lineY, size, colour, "left", 600);
      line = word;
      lineY += size + 4;
    } else {
      line = trial;
    }
  }
  if (line) text(ctx, line, x, lineY, size, colour, "left", 600);
}

function drawLogPanel(ctx, state) {
  const x = 330;
  const y = 104;
  const w = 700;
  const h = 548;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, "📒 Catch Log", x + 28, y + 36, 30, "#ffd9a0", "left", 900);
  text(ctx, `${state.log.length} fish · day worth 🪙 ${state.dayEarned}`, x + w - 28, y + 36, 21, "#ffd94e", "right", 900);
  text(ctx, `Goal: ${state.goal.label} — ${state.dayEarned}/${state.goal.target} coins${goalDone(state) ? " ★ DONE" : ""}`,
    x + 28, y + 68, 17, "#a8d8f0", "left", 700);
  addButton("panel:close", x + w - 104, y + h - 52, 80, 38, "Close ✕", { fontSize: 16 });

  const rows = logSummary(state);
  if (rows.length === 0) {
    text(ctx, "The log is empty. The lagoon is waiting.", x + w / 2, y + 220, 22, "#c8dcf0", "center", 700);
    return;
  }
  text(ctx, "Species", x + 110, y + 100, 15, "#ffd9a0", "left", 900);
  text(ctx, "Count", x + 380, y + 100, 15, "#ffd9a0", "center", 900);
  text(ctx, "Best", x + 478, y + 100, 15, "#ffd9a0", "center", 900);
  text(ctx, "Total kg", x + 568, y + 100, 15, "#ffd9a0", "center", 900);
  text(ctx, "Value", x + w - 34, y + 100, 15, "#ffd9a0", "right", 900);
  rows.slice(0, 9).forEach((row, i) => {
    const ry = y + 132 + i * 42;
    if (i % 2 === 0) {
      ctx.fillStyle = "rgba(255,246,230,0.07)";
      roundRect(ctx, x + 18, ry - 19, w - 36, 38, 9);
      ctx.fill();
    }
    drawFishPortrait(ctx, row.species, x + 58, ry, 16, state.time + i);
    text(ctx, `${row.species.name} ${"★".repeat(row.species.rarity)}`, x + 110, ry, 18, "#ffffff", "left", 800);
    text(ctx, `× ${row.count}`, x + 380, ry, 18, "#ffffff", "center", 800);
    text(ctx, `${row.best.toFixed(1)} kg`, x + 478, ry, 17, "#a8d8f0", "center", 700);
    text(ctx, row.weight.toFixed(1), x + 568, ry, 17, "#a8d8f0", "center", 700);
    text(ctx, `🪙 ${row.value}`, x + w - 34, ry, 18, "#ffd94e", "right", 900);
  });
  const best = state.bestWeight ? `${state.bestWeight.toFixed(1)} kg` : "—";
  text(ctx, `Heaviest fish: ${best} · Casts ${state.stats.casts} · Snapped ${state.stats.snapped} · Escaped ${state.stats.escaped}`,
    x + 28, y + h - 32, 15, "#a8d8f0", "left", 650);
}

function drawHelpPanel(ctx, state) {
  const x = 340;
  const y = 120;
  const w = 660;
  const h = 500;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, "How to fish Lanternfin Lagoon", x + 30, y + 40, 28, "#ffd9a0", "left", 900);
  const lines = [
    "🎯  Mouse aims the cast ring. Hold mouse or Space to",
    "      charge power, release to cast farther.",
    "👀  Watch the bobber. Nibbles tease; the real bite dips",
    "      it hard with a ! — click / Space in that window.",
    "🎣  Fighting: the fish telegraphs each run with an arrow.",
    "      Reel (hold) only while it rests or runs toward you.",
    "      Reeling into a surge spikes tension — lines snap!",
    "↔️  A / D (or ← →) lean the rod against the run to",
    "      bleed tension. Land it before it reaches deep water.",
    "🌅  Spots and time matter: dawn shallows, dusk pier,",
    "      and glowing things in the Moonpool at night.",
    "🛒  B shop · L log · 1/2/3 spots · M mute · P pause",
  ];
  lines.forEach((line, i) => {
    text(ctx, line, x + 34, y + 92 + i * 33, 19, "#eaf4ff", "left", 650);
  });
  addButton("panel:close", x + w - 120, y + h - 56, 92, 40, "Fish! 🎣", { fontSize: 16 });
}
