// Lanternfin Lagoon — painting the lagoon: sky, hills, pier, angler,
// layered water, and whatever is on the end of the line.

import { speciesById, spotById } from "./species.js";
import { ANGLER, VIEW } from "./state.js";
import { drawFish, hexWithAlpha } from "./fish-art.js";
import { clamp, rodTip } from "./fight.js";

const PALETTES = {
  dawn: {
    sky: ["#3a4a8c", "#c96f8e", "#ffb37a"],
    sun: "#ffd9a0",
    sunY: 330,
    hillFar: "#4a5a8c",
    hillNear: "#33456e",
    waterTop: "#3f7fa8",
    waterDeep: "#173a5e",
    sparkle: "rgba(255,205,150,0.85)",
    ambient: 0.85,
  },
  day: {
    sky: ["#3f8fd2", "#7ec8ee", "#d8f2f7"],
    sun: "#fff3b0",
    sunY: 110,
    hillFar: "#6fa88c",
    hillNear: "#4a8266",
    waterTop: "#2e9db8",
    waterDeep: "#14506e",
    sparkle: "rgba(255,255,255,0.9)",
    ambient: 1,
  },
  dusk: {
    sky: ["#2c2a63", "#8c4470", "#ff9a5c"],
    sun: "#ffb37a",
    sunY: 356,
    hillFar: "#4c4478",
    hillNear: "#322c56",
    waterTop: "#35648f",
    waterDeep: "#122c4e",
    sparkle: "rgba(255,180,110,0.9)",
    ambient: 0.8,
  },
  night: {
    sky: ["#070d2b", "#14224e", "#27406e"],
    sun: "#e8efff",
    sunY: 118,
    hillFar: "#1c2a4e",
    hillNear: "#121e3a",
    waterTop: "#1d4470",
    waterDeep: "#081a36",
    sparkle: "rgba(190,220,255,0.9)",
    ambient: 0.55,
  },
};

export function paletteFor(state) {
  return PALETTES[state.phase] || PALETTES.dusk;
}

// Deterministic pseudo-random from an integer seed, for stars and
// sparkles that must not drift between frames.
function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(0.62, pal.sky[1]);
  grad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY + 2);

  if (state.phase === "night" || state.phase === "dusk") {
    ctx.fillStyle = "#ffffff";
    const count = state.phase === "night" ? 130 : 45;
    for (let i = 0; i < count; i += 1) {
      const x = seeded(i * 3 + 1) * VIEW.w;
      const y = seeded(i * 3 + 2) * 300;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.4 + i));
      ctx.globalAlpha = tw * (state.phase === "night" ? 0.95 : 0.5);
      ctx.beginPath();
      ctx.arc(x, y, seeded(i) * 1.7 + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon with a soft halo.
  const sunX = state.phase === "dawn" ? 980 : state.phase === "day" ? 1020 : 900;
  const halo = ctx.createRadialGradient(sunX, pal.sunY, 8, sunX, pal.sunY, 190);
  halo.addColorStop(0, hexWithAlpha(pal.sun.startsWith("#") ? pal.sun : "#ffffff", 0.55));
  halo.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, pal.sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, pal.sunY, state.phase === "night" ? 34 : 44, 0, Math.PI * 2);
  ctx.fill();
  if (state.phase === "night") {
    ctx.fillStyle = pal.sky[1];
    ctx.beginPath();
    ctx.arc(sunX + 18, pal.sunY - 10, 30, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slow clouds.
  ctx.fillStyle = state.phase === "night" ? "rgba(30,44,84,0.75)" : "rgba(255,244,230,0.55)";
  for (let i = 0; i < 5; i += 1) {
    const cx = ((seeded(i * 7) * 1400 + state.time * (4 + i * 2)) % 1500) - 120;
    const cy = 56 + i * 44 + seeded(i * 11) * 22;
    drawCloud(ctx, cx, cy, 52 + i * 13);
  }
}

function drawCloud(ctx, x, y, size) {
  ctx.beginPath();
  ctx.ellipse(x, y, size, size * 0.32, 0, 0, Math.PI * 2);
  ctx.ellipse(x - size * 0.55, y + size * 0.1, size * 0.62, size * 0.24, 0, 0, Math.PI * 2);
  ctx.ellipse(x + size * 0.55, y + size * 0.08, size * 0.66, size * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, state, pal) {
  const spot = spotById(state.spotId);
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.w; x += 40) {
    const y = VIEW.waterY - 88 - Math.sin((x + spot.hillShift) * 0.006) * 52 - Math.sin(x * 0.017) * 18;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, VIEW.waterY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.w; x += 40) {
    const y = VIEW.waterY - 34 - Math.sin((x + 200 + spot.hillShift) * 0.009) * 34;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW.w, VIEW.waterY);
  ctx.closePath();
  ctx.fill();

  // Pine silhouettes on the near hill.
  ctx.fillStyle = pal.hillNear;
  for (let i = 0; i < 16; i += 1) {
    const x = 30 + seeded(i * 13 + spot.hillShift) * 1220;
    const baseY = VIEW.waterY - 30 - Math.sin((x + 200 + spot.hillShift) * 0.009) * 34;
    const h = 34 + seeded(i * 5) * 30;
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x - 11, baseY);
    ctx.lineTo(x + 11, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, spotById(state.spotId).tint);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);

  // Sun/moon reflection column, shimmering.
  const sunX = state.phase === "dawn" ? 980 : state.phase === "day" ? 1020 : 900;
  for (let i = 0; i < 26; i += 1) {
    const y = VIEW.waterY + 10 + i * 10.5;
    const w = 26 + i * 7 + Math.sin(state.time * 2.2 + i * 1.7) * 16;
    ctx.globalAlpha = 0.34 - i * 0.01;
    ctx.fillStyle = pal.sparkle;
    roundRect(ctx, sunX - w / 2 + Math.sin(state.time * 1.6 + i) * 9, y, w, 3.4, 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Lantern reflections near the pier.
  for (const lx of [96, 330]) {
    for (let i = 0; i < 9; i += 1) {
      const y = VIEW.waterY + 14 + i * 15;
      const w = 14 + i * 5 + Math.sin(state.time * 2.6 + i * 2 + lx) * 7;
      ctx.globalAlpha = 0.3 - i * 0.028;
      ctx.fillStyle = "#ffca7a";
      roundRect(ctx, lx - w / 2, y, w, 3, 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Underwater light rays.
  ctx.save();
  ctx.globalAlpha = state.phase === "night" ? 0.05 : 0.1;
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 5; i += 1) {
    const x = 520 + i * 170 + Math.sin(state.time * 0.4 + i) * 22;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY);
    ctx.lineTo(x + 56, VIEW.waterY);
    ctx.lineTo(x + 150, VIEW.h);
    ctx.lineTo(x + 40, VIEW.h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Seabed, stones, and weed.
  ctx.fillStyle = "rgba(8,24,44,0.55)";
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  for (let x = 0; x <= VIEW.w; x += 60) {
    ctx.lineTo(x, VIEW.h - 26 - Math.sin(x * 0.011) * 14);
  }
  ctx.lineTo(VIEW.w, VIEW.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(70,170,140,0.6)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (let i = 0; i < 22; i += 1) {
    const x = 380 + seeded(i * 17) * 880;
    const sway = Math.sin(state.time * 1.3 + i * 1.9) * 9;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.h - 18);
    ctx.quadraticCurveTo(x + sway, VIEW.h - 66, x + sway * 1.7, VIEW.h - 104 - seeded(i) * 40);
    ctx.stroke();
  }
}

function drawSurface(ctx, state, pal) {
  // Animated wave crest line over everything at the waterline.
  ctx.strokeStyle = pal.sparkle;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.w; x += 16) {
    const y = VIEW.waterY + Math.sin(x * 0.028 + state.time * 2.4) * 3.2;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Sparkle flecks.
  ctx.fillStyle = pal.sparkle;
  for (let i = 0; i < 42; i += 1) {
    const x = seeded(i * 23) * VIEW.w;
    const y = VIEW.waterY + 6 + seeded(i * 29) * 120;
    const tw = Math.abs(Math.sin(state.time * 2 + i * 2.4));
    ctx.globalAlpha = tw * 0.55;
    ctx.fillRect(x, y, 9 + tw * 12, 2);
  }
  ctx.globalAlpha = 1;
}

function drawReeds(ctx, state, pal) {
  const density = spotById(state.spotId).reedDensity;
  const clusters = Math.round(9 * density);
  for (let c = 0; c < clusters; c += 1) {
    const baseX = c < clusters / 2 ? 14 + c * 26 : 1130 + (c - clusters / 2) * 30;
    for (let i = 0; i < 6; i += 1) {
      const x = baseX + seeded(c * 31 + i) * 34;
      const h = 92 + seeded(c * 7 + i * 3) * 86;
      const sway = Math.sin(state.time * 1.5 + c + i) * 7;
      ctx.strokeStyle = state.phase === "night" ? "#1d4a3a" : "#2e7d54";
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x, VIEW.waterY + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, VIEW.waterY - h * 0.55, x + sway, VIEW.waterY - h);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = "#7a4a26";
        roundRect(ctx, x + sway - 4, VIEW.waterY - h - 16, 8, 30, 4);
        ctx.fill();
      }
    }
  }
  void pal;
}

function drawLantern(ctx, state, x, y, scale = 1) {
  const flicker = 0.86 + Math.sin(state.time * 9 + x) * 0.07 + Math.sin(state.time * 23 + x) * 0.05;
  const glowR = 86 * scale * flicker;
  const glow = ctx.createRadialGradient(x, y, 4, x, y, glowR);
  glow.addColorStop(0, "rgba(255,196,110,0.75)");
  glow.addColorStop(0.4, "rgba(255,160,80,0.28)");
  glow.addColorStop(1, "rgba(255,160,80,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, glowR, 0, Math.PI * 2);
  ctx.fill();
  // Post and cap.
  ctx.fillStyle = "#4a3421";
  ctx.fillRect(x - 3 * scale, y + 14 * scale, 6 * scale, 74 * scale);
  ctx.fillStyle = "#2e2015";
  ctx.beginPath();
  ctx.moveTo(x - 17 * scale, y - 14 * scale);
  ctx.lineTo(x + 17 * scale, y - 14 * scale);
  ctx.lineTo(x + 9 * scale, y - 26 * scale);
  ctx.lineTo(x - 9 * scale, y - 26 * scale);
  ctx.closePath();
  ctx.fill();
  // Paper body.
  const body = ctx.createLinearGradient(x, y - 14 * scale, x, y + 16 * scale);
  body.addColorStop(0, "#ffe6b0");
  body.addColorStop(1, "#ffab52");
  ctx.fillStyle = body;
  roundRect(ctx, x - 13 * scale, y - 14 * scale, 26 * scale, 30 * scale, 9 * scale);
  ctx.fill();
  ctx.strokeStyle = "rgba(140,80,30,0.55)";
  ctx.lineWidth = 1.6;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 8 * scale, y - 13 * scale);
    ctx.lineTo(x + i * 8 * scale, y + 15 * scale);
    ctx.stroke();
  }
}

function drawPier(ctx, state) {
  const y = VIEW.pierY;
  // Posts going into the water.
  ctx.fillStyle = "#4a3421";
  for (const x of [36, 150, 264, 368]) {
    ctx.fillRect(x, y, 16, 150);
    ctx.fillStyle = "rgba(20,40,60,0.35)";
    ctx.fillRect(x, VIEW.waterY + 22, 16, 128);
    ctx.fillStyle = "#4a3421";
  }
  // Deck planks.
  for (let i = 0; i < 13; i += 1) {
    const x = i * 32;
    ctx.fillStyle = i % 2 === 0 ? "#8a5f36" : "#7c5430";
    roundRect(ctx, x + 1, y - 12, 30, 15, 3);
    ctx.fill();
    ctx.fillStyle = "rgba(255,220,170,0.18)";
    ctx.fillRect(x + 3, y - 11, 26, 3);
  }
  ctx.fillStyle = "#5e4023";
  ctx.fillRect(0, y + 3, 416, 9);
  // Rope rail at the back.
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(8, y - 64);
  ctx.quadraticCurveTo(120, y - 44, 232, y - 62);
  ctx.quadraticCurveTo(320, y - 46, 404, y - 60);
  ctx.stroke();
  for (const x of [10, 232, 402]) {
    ctx.fillStyle = "#4a3421";
    ctx.fillRect(x - 4, y - 72, 8, 62);
  }
  // Bucket and spare rod resting on the deck.
  ctx.fillStyle = "#b8543f";
  ctx.beginPath();
  ctx.moveTo(118, y - 12);
  ctx.lineTo(126, y - 40);
  ctx.lineTo(158, y - 40);
  ctx.lineTo(166, y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#8c3b2a";
  ctx.fillRect(124, y - 44, 36, 6);
  ctx.strokeStyle = "#6e4a26";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(60, y - 14);
  ctx.lineTo(150, y - 84);
  ctx.stroke();

  drawLantern(ctx, state, 96, y - 92, 1);
  drawLantern(ctx, state, 356, y - 88, 0.9);
}

function drawAngler(ctx, state) {
  const { x, y } = ANGLER;
  const tip = rodTip(state);
  const bob = Math.sin(state.time * 1.8) * 1.6;
  const lean = state.fight ? state.fight.lean * 7 : 0;
  ctx.save();
  ctx.translate(x + lean, y + bob);
  // Shadow on the deck.
  ctx.fillStyle = "rgba(20,20,40,0.3)";
  ctx.beginPath();
  ctx.ellipse(2, 2, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and boots.
  ctx.strokeStyle = "#33415e";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.lineTo(-14, -6);
  ctx.moveTo(8, -52);
  ctx.lineTo(20, -6);
  ctx.stroke();
  ctx.fillStyle = "#26314a";
  roundRect(ctx, -28, -12, 26, 10, 4);
  ctx.fill();
  roundRect(ctx, 10, -12, 28, 10, 4);
  ctx.fill();
  // Coat.
  const coat = ctx.createLinearGradient(0, -118, 0, -44);
  coat.addColorStop(0, "#e8763a");
  coat.addColorStop(1, "#c25424");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-20, -46);
  ctx.quadraticCurveTo(-26, -96, -12, -116);
  ctx.lineTo(16, -116);
  ctx.quadraticCurveTo(28, -92, 22, -46);
  ctx.quadraticCurveTo(0, -38, -20, -46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f4c95c";
  ctx.fillRect(-19, -66, 42, 7); // belt
  // Scarf.
  ctx.fillStyle = "#2e8c7a";
  roundRect(ctx, -14, -124, 32, 13, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -114);
  ctx.quadraticCurveTo(-30 + Math.sin(state.time * 2.4) * 4, -92, -24, -72);
  ctx.lineTo(-8, -76);
  ctx.quadraticCurveTo(-12, -96, -4, -112);
  ctx.closePath();
  ctx.fill();
  // Head and hat.
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath();
  ctx.arc(3, -136, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#26314a";
  ctx.beginPath();
  ctx.arc(11, -138, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b87a52";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(10, -128, 6, 0.2, 1.9);
  ctx.stroke();
  ctx.fillStyle = "#f4c95c";
  ctx.beginPath();
  ctx.ellipse(2, -150, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(2, -150, 17, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#e85447";
  ctx.fillRect(-15, -154, 34, 6);
  // Arms reaching to the rod grip.
  const gripX = 44;
  const gripY = -92;
  ctx.strokeStyle = "#d96a30";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(8, -106);
  ctx.quadraticCurveTo(30, -102, gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = "#c25424";
  ctx.beginPath();
  ctx.moveTo(2, -98);
  ctx.quadraticCurveTo(24, -84, gripX - 8, gripY + 12);
  ctx.stroke();
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath();
  ctx.arc(gripX, gripY, 7, 0, Math.PI * 2);
  ctx.arc(gripX - 9, gripY + 13, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // The rod itself, bending with tension.
  const grip = { x: x + lean + 44, y: y + bob - 92 };
  ctx.strokeStyle = "#5e4023";
  ctx.lineWidth = 5.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 16);
  ctx.quadraticCurveTo(
    grip.x + (tip.x - grip.x) * 0.55,
    grip.y + (tip.y - grip.y) * 0.62 - tip.bend * 26,
    tip.x,
    tip.y,
  );
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,225,180,0.65)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(grip.x - 24, grip.y + 13);
  ctx.quadraticCurveTo(
    grip.x + (tip.x - grip.x) * 0.55,
    grip.y + (tip.y - grip.y) * 0.62 - tip.bend * 26 - 2,
    tip.x,
    tip.y - 1,
  );
  ctx.stroke();
  // Reel.
  ctx.fillStyle = "#8c94a8";
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a5268";
  ctx.beginPath();
  ctx.arc(grip.x - 4, grip.y + 14, 4, 0, Math.PI * 2);
  ctx.fill();
  return tip;
}

function lineColour(tension) {
  if (tension > 0.82) return "#ff5a4e";
  if (tension > 0.58) return "#ffb84e";
  return "rgba(240,248,255,0.92)";
}

function drawLine(ctx, state, tip) {
  let end = null;
  let tension = 0.12;
  if (state.mode === "casting" && state.lureFlight) {
    const f = state.lureFlight;
    end = lurePosition(f);
  } else if ((state.mode === "waiting" || state.mode === "bite") && state.bobber.visible) {
    end = { x: state.bobber.x, y: VIEW.waterY + 2 + state.bobber.dip * 13 };
    tension = state.mode === "bite" ? 0.5 : 0.18;
  } else if (state.mode === "fight" && state.fight) {
    end = fightFishPosition(state);
    tension = state.fight.tension;
  } else if (state.mode === "landed") {
    end = { x: 430, y: VIEW.waterY - 66 };
    tension = 0.3;
  }
  if (!end) {
    // Idle: line dangles from the tip with a tiny lure.
    end = { x: tip.x + 16 + Math.sin(state.time * 1.7) * 5, y: tip.y + 66 };
  }
  const sag = clamp(90 - tension * 120, 2, 90);
  ctx.strokeStyle = lineColour(tension);
  ctx.lineWidth = 1.6 + tension * 2.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
  ctx.stroke();
  // Lure glint at the end when not fighting.
  if (state.mode !== "fight") {
    ctx.fillStyle = "#ffd94e";
    ctx.beginPath();
    ctx.arc(end.x, end.y, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e85447";
    ctx.beginPath();
    ctx.arc(end.x, end.y - 3, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  return end;
}

export function lurePosition(flight) {
  const t = clamp(flight.t, 0, 1);
  return {
    x: flight.fromX + (flight.toX - flight.fromX) * t,
    y: flight.fromY + (flight.toY - flight.fromY) * t - Math.sin(t * Math.PI) * flight.peak,
  };
}

export function fightFishPosition(state) {
  const fight = state.fight;
  const leapY = fight.leap > 0 ? Math.sin(fight.leap * Math.PI) * 86 : 0;
  return { x: fight.x, y: fight.y - leapY };
}

function drawBobberAndShadow(ctx, state) {
  if (state.mode === "waiting" || state.mode === "bite") {
    const bx = state.bobber.x;
    // The approaching fish, a clear shadow under the bobber.
    if (state.approaching) {
      const approach = state.mode === "bite" ? 1 : clamp(1 - state.waitTimer / 5, 0.15, 0.92);
      const sx = bx - (1 - approach) * 190 + Math.sin(state.time * 2.1) * 8;
      const sy = VIEW.waterY + 62 + Math.sin(state.time * 1.6) * 7;
      drawFish(ctx, state.approaching, sx, sy, 44, {
        swim: state.time * 1.6,
        alpha: 0.34 + approach * 0.4,
        silhouette: approach < 0.75,
      });
    }
    const dip = state.bobber.dip;
    const by = VIEW.waterY + 2 + dip * 15 + Math.sin(state.time * 3.2) * 2;
    // Bobber: red top, white belly, stem.
    ctx.strokeStyle = "#f4f0e6";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(bx, by - 4);
    ctx.lineTo(bx, by - 24);
    ctx.stroke();
    ctx.fillStyle = "#e85447";
    ctx.beginPath();
    ctx.arc(bx, by, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "#fff8ea";
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "rgba(20,30,50,0.4)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.stroke();
    if (state.mode === "bite") {
      const pulse = 1 + Math.sin(state.time * 16) * 0.14;
      ctx.save();
      ctx.translate(bx + 34, by - 62);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#ffd94e";
      ctx.strokeStyle = "#8c5a10";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5e3a08";
      ctx.font = "900 38px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", 0, 2);
      ctx.restore();
      // Expanding bite rings.
      for (let i = 0; i < 3; i += 1) {
        const r = 24 + ((state.time * 90 + i * 30) % 90);
        ctx.globalAlpha = Math.max(0, 0.8 - r / 130);
        ctx.strokeStyle = "#ffe98a";
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.ellipse(bx, VIEW.waterY + 9, r, r * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  if (state.mode === "aim" || state.mode === "charge" || state.mode === "bite") {
    // Cast target ring on the water; during a bite it rings the bobber.
    const tx = state.mode === "bite" ? state.bobber.x : state.aimX;
    const pulse = 1 + Math.sin(state.time * 4) * 0.08;
    ctx.strokeStyle = "rgba(255,233,138,0.95)";
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(tx, VIEW.waterY + 10, 42 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(tx, VIEW.waterY + 10, 22 * pulse, 6.5 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,233,138,0.95)";
    ctx.beginPath();
    ctx.arc(tx, VIEW.waterY + 10, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAmbientFish(ctx, state) {
  for (const fish of state.ambientFish) {
    if (state.mode === "fight" && Math.abs(fish.x - state.fight.x) < 90) continue;
    drawFish(ctx, speciesById(fish.speciesId), fish.x, fish.y + Math.sin(fish.phase * 1.4) * 6, fish.size, {
      swim: fish.phase,
      flip: fish.dir < 0,
      alpha: 0.5,
      silhouette: true,
    });
  }
}

function drawHookedFish(ctx, state) {
  if (state.mode === "fight" && state.fight) {
    const fight = state.fight;
    const pos = fightFishPosition(state);
    const size = 34 + fight.weight * 9;
    const angle = fight.leap > 0
      ? -0.7 + fight.leap * 1.1
      : clamp(fight.vx * 0.0012, -0.4, 0.4) + (fight.phase === "telegraph" ? Math.sin(state.time * 26) * 0.09 : 0);
    // Wake and foam when near the surface.
    if (pos.y < VIEW.waterY + 58) {
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      for (let i = 0; i < 7; i += 1) {
        const fx = pos.x - 52 + i * 17 + Math.sin(state.time * 7 + i) * 5;
        ctx.beginPath();
        ctx.ellipse(fx, VIEW.waterY + 8, 13, 4.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawFish(ctx, fight.species, pos.x, pos.y, size, {
      swim: state.time * (fight.phase === "surge" ? 2.6 : 1.5),
      angle,
      flip: fight.dir < 0 && fight.leap <= 0,
      glowBoost: 1.25,
    });
    // Direction arrow: the readable tell.
    if (fight.phase === "telegraph" || fight.phase === "surge") {
      const ax = pos.x + fight.dir * (size * 1.5 + 26);
      const ay = Math.min(pos.y, VIEW.waterY - 26);
      ctx.fillStyle = fight.phase === "surge" ? "#ff5a4e" : "#ffd94e";
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(fight.dir, 1);
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(-8, -13);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-8, 13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  if (state.mode === "landed" && state.catchCard) {
    const species = speciesById(state.catchCard.entry.speciesId);
    const swing = Math.sin(state.time * 3.2) * 0.16;
    drawFish(ctx, species, 430, VIEW.waterY - 52, 40 + state.catchCard.entry.weight * 8, {
      swim: state.time * 2.2,
      angle: -0.5 + swing,
    });
  }
}

function drawRipplesAndParticles(ctx, state) {
  for (const ripple of state.ripples) {
    ctx.globalAlpha = Math.max(0, ripple.alpha);
    ctx.strokeStyle = "#eaf7ff";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.r, ripple.r * 0.27, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const p of state.particles) {
    const fade = 1 - p.age / p.life;
    ctx.globalAlpha = Math.max(0, fade);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.6 + fade * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function drawScene(ctx, state) {
  const pal = paletteFor(state);
  drawSky(ctx, state, pal);
  drawHills(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawAmbientFish(ctx, state);
  drawReeds(ctx, state, pal);
  drawPier(ctx, state);
  const tip = drawAngler(ctx, state);
  drawLine(ctx, state, tip);
  drawBobberAndShadow(ctx, state);
  drawHookedFish(ctx, state);
  drawSurface(ctx, state, pal);
  drawRipplesAndParticles(ctx, state);
  if (state.phase === "night") {
    // Fireflies over the water.
    ctx.fillStyle = "#ffe98a";
    for (let i = 0; i < 26; i += 1) {
      const x = (seeded(i * 41) * 1240 + Math.sin(state.time * 0.7 + i * 2) * 26 + 1280) % 1280;
      const y = 300 + seeded(i * 43) * 150 + Math.cos(state.time * 1.1 + i) * 14;
      ctx.globalAlpha = 0.35 + Math.abs(Math.sin(state.time * 2 + i * 1.7)) * 0.65;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
