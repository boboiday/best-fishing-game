// Lanternfin Lagoon — game state, the day clock, the catch log,
// the daily goal, and gentle persistence that never breaks file://.

import { LINES, LURES, RODS, gearById, speciesById, valueOf } from "./species.js";

export const VIEW = { w: 1280, h: 720, waterY: 438, pierY: 452 };
export const ANGLER = { x: 238, y: 452 };
export const DAY_SECONDS = 300; // one full dawn→night cycle

export function phaseForHour(hour) {
  if (hour >= 5 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "dusk";
  return "night";
}

export const PHASE_LABEL = {
  dawn: "Dawn",
  day: "Day",
  dusk: "Dusk",
  night: "Night",
};

export function formatClock(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function createState() {
  return {
    time: 0, // animation clock, seconds
    hour: 18.2, // start at golden dusk
    phase: "dusk",
    spotId: "pier",
    coins: 120,
    gear: { rod: "willow", lure: "worm", line: "cotton" },
    owned: { rod: ["willow"], lure: ["worm"], line: ["cotton"] },
    log: [], // { speciesId, name, weight, value, rarity, phase, spot }
    dayEarned: 0,
    bestWeight: 0,
    goal: { kind: "earn", target: 650, label: "Earn 650 coins today" },
    mode: "aim", // aim|charge|casting|waiting|bite|fight|landed
    charge: 0,
    aimX: 820,
    mouse: { x: 820, y: 300, down: false },
    keys: {},
    bobber: { x: 0, y: 0, visible: false, dip: 0 },
    lureFlight: null, // { t, dur, fromX, fromY, toX, toY }
    waitTimer: 0,
    nibbleTimer: 0,
    biteWindow: 0,
    approaching: null, // species shadowing the bobber
    fight: null, // see fight.js
    ripples: [],
    particles: [],
    ambientFish: seedAmbientFish(),
    toast: null, // { text, until, tone }
    catchCard: null, // { entry, until }
    panel: null, // null | "shop" | "log" | "help"
    paused: false,
    muted: false,
    shot: null,
    frozen: false,
    rng: Math.random,
    stats: { casts: 0, bites: 0, missed: 0, snapped: 0, escaped: 0 },
  };
}

function seedAmbientFish() {
  const fish = [];
  for (let i = 0; i < 9; i += 1) {
    fish.push({
      x: 420 + i * 95,
      y: 500 + (i % 4) * 46,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 14 + (i % 5) * 5,
      size: 22 + (i % 3) * 9,
      phase: i * 1.37,
      speciesId: ["puddle-perch", "reed-darter", "copper-bream", "dusk-trout"][i % 4],
    });
  }
  return fish;
}

export function equippedRod(state) {
  return gearById(RODS, state.gear.rod);
}
export function equippedLure(state) {
  return gearById(LURES, state.gear.lure);
}
export function equippedLine(state) {
  return gearById(LINES, state.gear.line);
}

export function advanceClock(state, dt) {
  if (state.frozen) return;
  state.hour = (state.hour + (dt / DAY_SECONDS) * 24) % 24;
  state.phase = phaseForHour(state.hour);
}

export function goalProgress(state) {
  if (state.goal.kind === "earn") {
    return Math.min(1, state.dayEarned / state.goal.target);
  }
  const caught = state.log.some((e) => e.speciesId === state.goal.speciesId);
  return caught ? 1 : 0;
}

export function goalDone(state) {
  return goalProgress(state) >= 1;
}

// Record a landed fish: coins land immediately (the pier buyer pays
// on the spot), the log grows, and the day's worth ticks up.
export function recordCatch(state, species, weightKg) {
  const value = valueOf(species, weightKg);
  const entry = {
    speciesId: species.id,
    name: species.name,
    weight: weightKg,
    value,
    rarity: species.rarity,
    phase: state.phase,
    spot: state.spotId,
  };
  state.log.push(entry);
  state.coins += value;
  state.dayEarned += value;
  state.bestWeight = Math.max(state.bestWeight, weightKg);
  return entry;
}

export function logSummary(state) {
  const bySpecies = new Map();
  for (const entry of state.log) {
    const row = bySpecies.get(entry.speciesId) || {
      species: speciesById(entry.speciesId),
      count: 0,
      weight: 0,
      value: 0,
      best: 0,
    };
    row.count += 1;
    row.weight += entry.weight;
    row.value += entry.value;
    row.best = Math.max(row.best, entry.weight);
    bySpecies.set(entry.speciesId, row);
  }
  return [...bySpecies.values()].sort((a, b) => b.value - a.value);
}

export function showToast(state, text, tone = "info", seconds = 2.4) {
  state.toast = { text, tone, until: state.time + seconds };
}

export function addRipple(state, x, y, strength = 1) {
  state.ripples.push({ x, y, r: 6, alpha: 0.75, strength });
  if (state.ripples.length > 40) state.ripples.splice(0, state.ripples.length - 40);
}

export function addParticles(state, x, y, count, options = {}) {
  const {
    colour = "#dff4ff",
    speed = 160,
    gravity = 520,
    life = 0.7,
    size = 3.4,
    spread = Math.PI,
    angle = -Math.PI / 2,
  } = options;
  for (let i = 0; i < count; i += 1) {
    const a = angle + (state.rng() - 0.5) * spread;
    const v = speed * (0.35 + state.rng() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: life * (0.6 + state.rng() * 0.7),
      age: 0,
      size: size * (0.6 + state.rng() * 0.9),
      colour,
      gravity,
    });
  }
  if (state.particles.length > 420) {
    state.particles.splice(0, state.particles.length - 420);
  }
}

export function updateAmbient(state, dt) {
  for (const fish of state.ambientFish) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt;
    if (fish.x > 1260) fish.dir = -1;
    if (fish.x < 360) fish.dir = 1;
  }
  for (const ripple of state.ripples) {
    ripple.r += dt * 46 * ripple.strength;
    ripple.alpha -= dt * 0.55;
  }
  state.ripples = state.ripples.filter((r) => r.alpha > 0.02);
  for (const p of state.particles) {
    p.age += dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  if (state.toast && state.time > state.toast.until && !state.frozen) {
    state.toast = null;
  }
  if (state.catchCard && state.time > state.catchCard.until && !state.frozen) {
    state.catchCard = null;
    if (state.mode === "landed") state.mode = "aim";
  }
}

const SAVE_KEY = "lanternfin-lagoon-save-v1";

export function saveGame(state) {
  try {
    const data = {
      coins: state.coins,
      gear: state.gear,
      owned: state.owned,
      log: state.log.slice(-80),
      dayEarned: state.dayEarned,
      bestWeight: state.bestWeight,
      spotId: state.spotId,
    };
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (err) {
    // file:// or private mode: the lagoon simply forgets. Fine.
  }
}

export function loadGame(state) {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (typeof data.coins === "number") state.coins = data.coins;
    if (data.gear) state.gear = { ...state.gear, ...data.gear };
    if (data.owned) state.owned = { ...state.owned, ...data.owned };
    if (Array.isArray(data.log)) state.log = data.log;
    if (typeof data.dayEarned === "number") state.dayEarned = data.dayEarned;
    if (typeof data.bestWeight === "number") state.bestWeight = data.bestWeight;
    if (data.spotId) state.spotId = data.spotId;
    return true;
  } catch (err) {
    return false;
  }
}
