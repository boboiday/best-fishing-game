// Lanternfin Lagoon — deterministic screenshot scenes.
// ?shot=cover|bite|shop|night&seed=1 freezes a rich, legible frame:
// same seed, same picture, every load. No drift, no surprises.

import { speciesById } from "./species.js";
import { VIEW, addParticles, addRipple } from "./state.js";

// Small seeded generator (mulberry32) so particles and ripples
// land in exactly the same places for a given seed.
export function seededRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedLog(state, entries) {
  state.log = entries.map(([speciesId, weight, value]) => {
    const species = speciesById(speciesId);
    return {
      speciesId,
      name: species.name,
      weight,
      value,
      rarity: species.rarity,
      phase: state.phase,
      spot: state.spotId,
    };
  });
  state.dayEarned = entries.reduce((sum, e) => sum + e[2], 0);
  state.bestWeight = Math.max(...entries.map((e) => e[1]));
}

function freeze(state, time) {
  state.frozen = true;
  state.time = time;
  state.mouse = { x: 900, y: 260, down: false };
  // Age particles a touch so spray hangs mid-air, not at the source.
  for (const p of state.particles) {
    p.age = p.life * 0.32;
    p.x += p.vx * 0.16;
    p.y += p.vy * 0.16 + 14;
  }
  for (const ripple of state.ripples) ripple.r += 26;
}

function coverScene(state) {
  state.hour = 18.35;
  state.phase = "dusk";
  state.spotId = "pier";
  state.coins = 486;
  state.gear = { rod: "bamboo", lure: "firefly", line: "braid" };
  state.owned = {
    rod: ["willow", "bamboo"],
    lure: ["worm", "firefly"],
    line: ["cotton", "braid"],
  };
  seedLog(state, [
    ["puddle-perch", 0.7, 29],
    ["copper-bream", 1.8, 122],
    ["reed-darter", 0.5, 28],
    ["dusk-trout", 2.1, 248],
    ["lantern-koi", 2.4, 312],
    ["copper-bream", 1.4, 95],
    ["lantern-koi", 3.1, 403],
  ]);
  // Mid-fight: a big Lantern Koi leaping on a taut line.
  const species = speciesById("lantern-koi");
  state.mode = "fight";
  state.fight = {
    species,
    weight: 3.4,
    x: 842,
    y: VIEW.waterY + 30,
    vx: 120,
    vy: 0,
    dir: 1,
    phase: "surge",
    phaseTimer: 1.4,
    stamina: 21,
    staminaMax: species.stamina,
    tension: 0.78,
    lean: -0.85,
    distance: 0.46,
    leap: 0.52,
    splashTimer: 0.2,
  };
  state.aimX = 842;
  addParticles(state, 842, VIEW.waterY + 2, 54, { speed: 300, size: 4, life: 0.9 });
  addParticles(state, 790, VIEW.waterY + 4, 22, { speed: 190, size: 3.2 });
  addRipple(state, 842, VIEW.waterY + 9, 1.9);
  addRipple(state, 842, VIEW.waterY + 9, 1.4);
  addRipple(state, 760, VIEW.waterY + 10, 1.0);
  freeze(state, 42.6);
}

function biteScene(state) {
  state.hour = 6.4;
  state.phase = "dawn";
  state.spotId = "reed";
  state.coins = 238;
  seedLog(state, [
    ["puddle-perch", 0.6, 25],
    ["reed-darter", 0.4, 22],
    ["copper-bream", 1.6, 109],
    ["puddle-perch", 0.8, 34],
  ]);
  state.mode = "bite";
  state.biteWindow = 0.7;
  state.bobber = { x: 806, y: VIEW.waterY + 16, visible: true, dip: 1 };
  state.approaching = speciesById("lantern-koi");
  state.aimX = 806;
  addRipple(state, 806, VIEW.waterY + 9, 1.7);
  addRipple(state, 806, VIEW.waterY + 9, 1.2);
  addRipple(state, 806, VIEW.waterY + 9, 0.8);
  addParticles(state, 806, VIEW.waterY + 2, 14, { speed: 130, size: 3 });
  state.toast = { text: "Bite! Click or press Space — NOW!", tone: "warn", until: 9999 };
  freeze(state, 18.25);
}

function shopScene(state) {
  state.hour = 18.1;
  state.phase = "dusk";
  state.spotId = "pier";
  state.coins = 742;
  state.gear = { rod: "bamboo", lure: "firefly", line: "cotton" };
  state.owned = {
    rod: ["willow", "bamboo"],
    lure: ["worm", "firefly"],
    line: ["cotton"],
  };
  seedLog(state, [
    ["puddle-perch", 0.7, 29],
    ["dusk-trout", 2.3, 271],
    ["lantern-koi", 2.8, 364],
    ["copper-bream", 1.9, 129],
    ["brass-catfish", 3.6, 346],
    ["lantern-koi", 1.7, 221],
  ]);
  state.mode = "aim";
  state.panel = "shop";
  state.aimX = 900;
  addRipple(state, 1010, VIEW.waterY + 10, 1.1);
  addRipple(state, 520, VIEW.waterY + 12, 0.8);
  freeze(state, 27.4);
}

function nightScene(state) {
  state.hour = 22.6;
  state.phase = "night";
  state.spotId = "moonpool";
  state.coins = 913;
  state.gear = { rod: "carbon", lure: "prism", line: "braid" };
  state.owned = {
    rod: ["willow", "bamboo", "carbon"],
    lure: ["worm", "firefly", "prism"],
    line: ["cotton", "braid"],
  };
  seedLog(state, [
    ["dusk-trout", 2.0, 236],
    ["brass-catfish", 4.1, 394],
    ["moon-eel", 2.6, 442],
    ["velvet-ray", 3.8, 779],
    ["moon-eel", 3.3, 561],
    ["aurora-fin", 4.6, 1564],
  ]);
  // A glowing Aurora Fin on the line near the surface, counted in
  // the log, with its catch card still up.
  const species = speciesById("aurora-fin");
  state.mode = "fight";
  state.fight = {
    species,
    weight: 5.2,
    x: 868,
    y: VIEW.waterY + 40,
    vx: -90,
    vy: 0,
    dir: -1,
    phase: "telegraph",
    phaseTimer: 0.5,
    stamina: 34,
    staminaMax: species.stamina,
    tension: 0.64,
    lean: 0.8,
    distance: 0.38,
    leap: 0.34,
    splashTimer: 0.2,
  };
  state.aimX = 868;
  addParticles(state, 868, VIEW.waterY + 2, 40, {
    colour: "#8affd1",
    speed: 260,
    size: 3.8,
    life: 0.95,
  });
  addRipple(state, 868, VIEW.waterY + 9, 1.8);
  addRipple(state, 868, VIEW.waterY + 9, 1.2);
  freeze(state, 63.8);
}

const SCENES = {
  cover: coverScene,
  bite: biteScene,
  shop: shopScene,
  night: nightScene,
};

export function applyShotFromUrl(state) {
  let params;
  try {
    params = new URLSearchParams(window.location.search);
  } catch (err) {
    return null;
  }
  const shot = params.get("shot");
  if (!shot || !SCENES[shot]) return null;
  const seed = Number.parseInt(params.get("seed") || "1", 10) || 1;
  state.rng = seededRng(seed);
  state.shot = shot;
  SCENES[shot](state);
  return shot;
}
