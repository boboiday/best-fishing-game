// Lanternfin Lagoon — cast, bite, hook, and the fight itself.
// The fight is about reading the fish: it telegraphs each surge,
// rests between runs, and punishes reeling at the wrong moment.

import {
  pickSpecies,
  rollWeight,
  spotById,
} from "./species.js";
import {
  ANGLER,
  VIEW,
  addParticles,
  addRipple,
  equippedLine,
  equippedLure,
  equippedRod,
  recordCatch,
  saveGame,
  showToast,
} from "./state.js";
import { playReelClick, playSound } from "./audio.js";

export function rodTip(state) {
  const bend = state.fight ? state.fight.tension * 0.55 : state.mode === "charge" ? state.charge * 0.3 : 0.08;
  const lean = state.fight ? state.fight.lean * 26 : 0;
  return {
    x: ANGLER.x + 118 + lean - bend * 34,
    y: ANGLER.y - 148 + bend * 46,
    bend,
    lean,
  };
}

export function castRange(state) {
  const rod = equippedRod(state);
  const spot = spotById(state.spotId);
  return {
    min: 470,
    max: Math.min(1210, 470 + 520 * rod.cast + spot.castBonus),
  };
}

export function beginCharge(state) {
  if (state.mode !== "aim" || state.panel || state.paused) return false;
  state.mode = "charge";
  state.charge = 0;
  return true;
}

export function releaseCast(state) {
  if (state.mode !== "charge") return;
  const range = castRange(state);
  const power = 0.25 + state.charge * 0.75;
  const targetX = clamp(state.aimX, range.min, range.min + (range.max - range.min) * power + 120);
  const tip = rodTip(state);
  state.mode = "casting";
  state.stats.casts += 1;
  state.lureFlight = {
    t: 0,
    dur: 0.72 + state.charge * 0.35,
    fromX: tip.x,
    fromY: tip.y,
    toX: clamp(targetX, range.min, range.max),
    toY: VIEW.waterY + 6,
    peak: 130 + state.charge * 150,
  };
  state.bobber.visible = false;
  playSound("cast");
}

export function updateCast(state, dt) {
  if (state.mode === "charge") {
    state.charge = Math.min(1, state.charge + dt * 0.85);
    return;
  }
  if (state.mode !== "casting" || !state.lureFlight) return;
  const flight = state.lureFlight;
  flight.t += dt / flight.dur;
  if (flight.t >= 1) {
    state.bobber = { x: flight.toX, y: flight.toY, visible: true, dip: 0 };
    state.lureFlight = null;
    state.mode = "waiting";
    state.approaching = pickSpecies(state, state.rng);
    scheduleBite(state);
    addRipple(state, state.bobber.x, VIEW.waterY + 8, 1.3);
    addParticles(state, state.bobber.x, VIEW.waterY + 4, 16, { speed: 120, size: 3 });
    playSound("plop");
  }
}

function scheduleBite(state) {
  const spot = spotById(state.spotId);
  const lure = equippedLure(state);
  const base = 2.6 + state.rng() * 4.2;
  state.waitTimer = base / (spot.biteRate * lure.bite);
  state.nibbleTimer = Math.min(1.4, state.waitTimer * 0.45);
}

export function updateWaiting(state, dt) {
  if (state.mode === "waiting") {
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);
    state.nibbleTimer -= dt;
    if (state.nibbleTimer <= 0 && state.waitTimer > 0.6) {
      state.nibbleTimer = 0.9 + state.rng() * 1.3;
      state.bobber.dip = 0.45;
      addRipple(state, state.bobber.x, VIEW.waterY + 8, 0.7);
      playSound("nibble");
    }
    state.waitTimer -= dt;
    if (state.waitTimer <= 0) {
      state.mode = "bite";
      // Common fish linger; rare ones give you a blink less.
      const rarity = state.approaching ? state.approaching.rarity : 1;
      state.biteWindow = Math.max(0.62, 0.95 - rarity * 0.06);
      state.bobber.dip = 1;
      state.stats.bites += 1;
      addRipple(state, state.bobber.x, VIEW.waterY + 8, 1.6);
      addRipple(state, state.bobber.x, VIEW.waterY + 8, 1.1);
      playSound("bite");
    }
    return;
  }
  if (state.mode === "bite") {
    state.biteWindow -= dt;
    state.bobber.dip = 1;
    if (state.biteWindow <= 0) {
      state.stats.missed += 1;
      state.mode = "aim";
      state.bobber.visible = false;
      state.approaching = null;
      showToast(state, "Too slow — it spat the lure out.", "warn");
      playSound("denied");
    }
  }
}

// Clicking during the bite window hooks the fish. Clicking while
// merely waiting scares it off: timing is the whole skill.
export function tryHook(state) {
  if (state.mode === "waiting") {
    state.stats.missed += 1;
    state.mode = "aim";
    state.bobber.visible = false;
    state.approaching = null;
    showToast(state, "Too early! Wait for the dip and the !", "warn");
    playSound("denied");
    return true;
  }
  if (state.mode !== "bite") return false;
  const species = state.approaching || pickSpecies(state, state.rng);
  const weight = rollWeight(species, state.rng);
  state.mode = "fight";
  state.bobber.visible = false;
  state.fight = {
    species,
    weight,
    x: state.bobber.x,
    y: VIEW.waterY + 66,
    vx: 0,
    vy: 0,
    dir: state.rng() < 0.5 ? -1 : 1,
    phase: "rest", // rest | telegraph | surge | toward
    phaseTimer: 0.9,
    stamina: species.stamina,
    staminaMax: species.stamina,
    tension: 0.32,
    lean: 0,
    distance: clamp((state.bobber.x - 360) / 760, 0.25, 1),
    leap: 0,
    splashTimer: 0,
  };
  addParticles(state, state.fight.x, VIEW.waterY + 4, 26, { speed: 200 });
  addRipple(state, state.fight.x, VIEW.waterY + 8, 1.8);
  showToast(state, `Hooked! A ${species.name} — read its runs.`, "good", 2.0);
  playSound("hook");
  return true;
}

function nextFightPhase(state) {
  const fight = state.fight;
  const species = fight.species;
  if (fight.phase === "rest") {
    // Telegraph first: the fish turns and shakes before it runs.
    fight.phase = "telegraph";
    fight.phaseTimer = 0.55;
    fight.dir = state.rng() < 0.5 ? -1 : 1;
  } else if (fight.phase === "telegraph") {
    fight.phase = state.rng() < 0.22 ? "toward" : "surge";
    fight.phaseTimer = species.rhythm * (0.42 + state.rng() * 0.3);
    addParticles(state, fight.x, VIEW.waterY + 4, 12, { speed: 150 });
    playSound("splash");
  } else {
    fight.phase = "rest";
    fight.phaseTimer = species.rhythm * (0.5 + state.rng() * 0.45);
  }
}

export function updateFight(state, dt, nowMs) {
  if (state.mode !== "fight" || !state.fight) return;
  const fight = state.fight;
  const species = fight.species;
  const rod = equippedRod(state);
  const line = equippedLine(state);
  const reeling = state.mouse.down || state.keys[" "];
  const leanInput =
    (state.keys["d"] || state.keys["arrowright"] ? 1 : 0) -
    (state.keys["a"] || state.keys["arrowleft"] ? 1 : 0);
  fight.lean += (leanInput - fight.lean) * Math.min(1, dt * 7);

  fight.phaseTimer -= dt;
  if (fight.phaseTimer <= 0) nextFightPhase(state);

  const tired = 1 - fight.stamina / fight.staminaMax;
  const surgePower = species.surge * (1 - tired * 0.45);
  let pull = 0;
  if (fight.phase === "surge") {
    pull = surgePower;
    fight.vx += fight.dir * 340 * surgePower * dt;
    fight.distance += dt * 0.16 * surgePower;
  } else if (fight.phase === "toward") {
    pull = -0.25;
    fight.vx += -fight.dir * 120 * dt;
    fight.distance -= dt * 0.1;
  } else if (fight.phase === "telegraph") {
    pull = surgePower * 0.35;
    fight.vx += fight.dir * 60 * dt;
  } else {
    pull = surgePower * 0.18;
    fight.vx *= Math.pow(0.25, dt);
  }

  // Leaning against the run bleeds tension; leaning with it feeds it.
  const counter = -fight.lean * fight.dir * rod.control;
  if (reeling) {
    playReelClick(nowMs);
    if (fight.phase === "surge") {
      // Mashing into a surge is how lines snap.
      fight.tension += dt * (0.85 * surgePower + 0.35) / line.tolerance;
      fight.stamina -= dt * 2.2;
    } else {
      // A tired fish comes in faster; a fresh one makes you earn it.
      const gain = (fight.phase === "toward" ? 0.17 : 0.115) * (1 + tired * 0.9);
      fight.distance -= dt * gain * (0.7 + rod.control * 0.4);
      fight.stamina -= dt * (5.5 + tired * 4);
      fight.tension += dt * 0.22 / line.tolerance;
    }
    fight.vx -= dt * 90; // drawn toward the pier
  } else {
    fight.tension -= dt * (fight.phase === "surge" ? 0.1 : 0.42);
    fight.stamina -= dt * 1.1;
  }
  fight.tension += dt * pull * 0.34 / line.tolerance;
  fight.tension -= dt * Math.max(0, counter) * 0.3;
  fight.tension = clamp(fight.tension, 0.04, 1.25);

  fight.x += fight.vx * dt;
  fight.vx *= Math.pow(0.45, dt);
  fight.x = clamp(fight.x, 390, 1230);
  fight.distance = clamp(fight.distance, 0, 1.15);

  // Depth follows distance; tired fish rise and roll near the top.
  const targetY = VIEW.waterY + 34 + fight.distance * 130 - tired * 26;
  fight.y += (targetY - fight.y) * Math.min(1, dt * 2.4);
  fight.leap = Math.max(0, fight.leap - dt * 1.6);
  if (fight.phase === "surge" && state.rng() < dt * 0.55 && fight.distance < 0.75) {
    fight.leap = 1;
    addParticles(state, fight.x, VIEW.waterY + 2, 22, { speed: 230 });
    playSound("splash");
  }
  fight.splashTimer -= dt;
  if (fight.y < VIEW.waterY + 52 && fight.splashTimer <= 0) {
    fight.splashTimer = 0.22;
    addRipple(state, fight.x, VIEW.waterY + 8, 0.9);
    if (fight.phase === "surge") {
      addParticles(state, fight.x, VIEW.waterY + 2, 7, { speed: 150, size: 2.8 });
    }
  }

  if (fight.tension >= 1) {
    endFight(state, "snap");
  } else if (fight.distance >= 1.12) {
    endFight(state, "escape");
  } else if (fight.distance <= 0.04) {
    // Stamina reaching zero only weakens the fish; you still have
    // to wind it all the way to the pier to land it.
    landFish(state);
  }
  fight.stamina = Math.max(0, fight.stamina);
}

function endFight(state, how) {
  const name = state.fight ? state.fight.species.name : "fish";
  if (how === "snap") {
    state.stats.snapped += 1;
    showToast(state, `Snap! The ${name} took your lure. Ease off during surges.`, "bad", 3);
    playSound("snap");
  } else {
    state.stats.escaped += 1;
    showToast(state, `The ${name} reached deep water and shook free.`, "bad", 3);
    playSound("splash");
  }
  if (state.fight) {
    addParticles(state, state.fight.x, VIEW.waterY + 4, 20, { speed: 180 });
  }
  state.fight = null;
  state.approaching = null;
  state.mode = "aim";
}

function landFish(state) {
  const { species, weight } = state.fight;
  const entry = recordCatch(state, species, weight);
  state.catchCard = { entry, until: state.time + 4.2 };
  state.mode = "landed";
  state.fight = null;
  state.approaching = null;
  addParticles(state, 420, VIEW.waterY - 30, species.rarity >= 4 ? 60 : 30, {
    colour: species.rarity >= 4 ? "#ffe98a" : "#dff4ff",
    speed: 240,
    gravity: 380,
    life: 1.0,
  });
  playSound(species.rarity >= 4 ? "rare" : "success");
  playSound("coin");
  saveGame(state);
}

export function fightHint(state) {
  if (!state.fight) return "";
  switch (state.fight.phase) {
    case "telegraph":
      return state.fight.dir < 0 ? "◀ It turns left — lean D, stop reeling!" : "It turns right — lean A, stop reeling! ▶";
    case "surge":
      return "SURGE! Let it run — do not reel!";
    case "toward":
      return "It runs toward you — reel fast!";
    default:
      return "It rests — reel now (hold mouse / Space).";
  }
}

export function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}
