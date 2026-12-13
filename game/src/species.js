// Lanternfin Lagoon — catalogue data: spots, species, and gear.
// Everything the lagoon contains is described here so the rules,
// the painter, and the shop all read from one source of truth.

export const SPOTS = [
  {
    id: "reed",
    name: "Reed Shallows",
    short: "Shallows",
    depth: "1.2 m · warm reeds",
    blurb: "Gentle water. Small fish, quick bites, easy fights.",
    castBonus: 0,
    biteRate: 1.25,
    tint: "#2e7d6b",
    reedDensity: 1.4,
    hillShift: 0,
  },
  {
    id: "pier",
    name: "Lantern Pier",
    short: "Pier",
    depth: "3.4 m · lantern light",
    blurb: "The classic cast. A mix of everything that swims.",
    castBonus: 40,
    biteRate: 1.0,
    tint: "#27618c",
    reedDensity: 0.7,
    hillShift: 60,
  },
  {
    id: "moonpool",
    name: "Moonpool Deep",
    short: "Moonpool",
    depth: "7.8 m · cold and dark",
    blurb: "Slow bites, heavy fish, and things that glow.",
    castBonus: 90,
    biteRate: 0.72,
    tint: "#1d3a6e",
    reedDensity: 0.35,
    hillShift: 130,
  },
];

// pattern: stripes | spots | bands | plain | glow
// body: round | long | tall | eel
// surge: how hard the fish pulls when it runs (0..1)
// rhythm: seconds between surge cycles; lower means busier fish.
export const SPECIES = [
  {
    id: "puddle-perch",
    name: "Puddle Perch",
    rarity: 1,
    weight: [0.2, 0.9],
    valuePerKg: 42,
    body: "round",
    pattern: "bands",
    colours: { back: "#7fae4c", belly: "#e8e3a1", fin: "#d98e32", mark: "#476b2a" },
    spots: ["reed", "pier"],
    times: ["dawn", "day", "dusk"],
    surge: 0.28,
    rhythm: 3.4,
    stamina: 26,
    note: "A cheerful first catch.",
  },
  {
    id: "reed-darter",
    name: "Reed Darter",
    rarity: 1,
    weight: [0.15, 0.6],
    valuePerKg: 55,
    body: "long",
    pattern: "stripes",
    colours: { back: "#3f9e8f", belly: "#d7f0d2", fin: "#f2c14e", mark: "#14524a" },
    spots: ["reed"],
    times: ["dawn", "day"],
    surge: 0.34,
    rhythm: 2.6,
    stamina: 22,
    note: "Darts, rests, darts again.",
  },
  {
    id: "copper-bream",
    name: "Copper Bream",
    rarity: 2,
    weight: [0.7, 2.4],
    valuePerKg: 68,
    body: "tall",
    pattern: "plain",
    colours: { back: "#b96a35", belly: "#f4c98b", fin: "#8c4520", mark: "#7a3c1c" },
    spots: ["reed", "pier"],
    times: ["day", "dusk"],
    surge: 0.44,
    rhythm: 3.8,
    stamina: 40,
    note: "Broad, stubborn, worth the wait.",
  },
  {
    id: "lantern-koi",
    name: "Lantern Koi",
    rarity: 3,
    weight: [1.1, 3.6],
    valuePerKg: 130,
    body: "round",
    pattern: "spots",
    colours: { back: "#f6f0e6", belly: "#fff8ea", fin: "#ff9d5c", mark: "#e85447" },
    spots: ["pier", "reed"],
    times: ["dusk", "dawn"],
    surge: 0.52,
    rhythm: 3.2,
    stamina: 52,
    note: "Drawn to lantern light at dusk.",
  },
  {
    id: "dusk-trout",
    name: "Dusk Trout",
    rarity: 3,
    weight: [0.9, 3.1],
    valuePerKg: 118,
    body: "long",
    pattern: "spots",
    colours: { back: "#5b6fb8", belly: "#f2c9d8", fin: "#e87fa1", mark: "#2c3566" },
    spots: ["pier", "moonpool"],
    times: ["dusk", "night"],
    surge: 0.6,
    rhythm: 2.9,
    stamina: 55,
    note: "Runs left, then right, then left.",
  },
  {
    id: "brass-catfish",
    name: "Brass Catfish",
    rarity: 3,
    weight: [1.8, 5.2],
    valuePerKg: 96,
    body: "round",
    pattern: "plain",
    colours: { back: "#8a7a3a", belly: "#e6d492", fin: "#6e5f2a", mark: "#574a1f" },
    whiskers: true,
    spots: ["pier", "moonpool"],
    times: ["night", "dusk"],
    surge: 0.66,
    rhythm: 4.4,
    stamina: 72,
    note: "Heavy, patient, then suddenly not.",
  },
  {
    id: "moon-eel",
    name: "Moon Eel",
    rarity: 4,
    weight: [1.4, 4.4],
    valuePerKg: 170,
    body: "eel",
    pattern: "glow",
    colours: { back: "#3a4a9e", belly: "#bcd6ff", fin: "#7fe7ff", mark: "#dff6ff" },
    glow: "#7fe7ff",
    spots: ["moonpool"],
    times: ["night"],
    surge: 0.72,
    rhythm: 2.7,
    stamina: 66,
    note: "A ribbon of cold light.",
  },
  {
    id: "ember-pike",
    name: "Ember Pike",
    rarity: 4,
    weight: [2.2, 6.8],
    valuePerKg: 185,
    body: "long",
    pattern: "stripes",
    colours: { back: "#a83a2e", belly: "#ffd9a0", fin: "#ff7a3c", mark: "#5e1a12" },
    spots: ["moonpool", "pier"],
    times: ["dawn", "dusk"],
    surge: 0.82,
    rhythm: 3.6,
    stamina: 84,
    note: "One huge run. Be ready to give line.",
  },
  {
    id: "velvet-ray",
    name: "Velvet Ray",
    rarity: 4,
    weight: [2.6, 7.5],
    valuePerKg: 205,
    body: "tall",
    pattern: "spots",
    colours: { back: "#5e3a8c", belly: "#d9c2f2", fin: "#9b6fd6", mark: "#f2e6ff" },
    spots: ["moonpool"],
    times: ["night", "dusk"],
    surge: 0.76,
    rhythm: 4.8,
    stamina: 92,
    note: "Glides like a slow kite.",
  },
  {
    id: "aurora-fin",
    name: "Aurora Fin",
    rarity: 5,
    weight: [3.0, 9.0],
    valuePerKg: 340,
    body: "tall",
    pattern: "glow",
    colours: { back: "#1f8c7a", belly: "#ffe9a8", fin: "#ff6fb5", mark: "#7fe7ff" },
    glow: "#8affd1",
    spots: ["moonpool"],
    times: ["night"],
    surge: 0.9,
    rhythm: 3.1,
    stamina: 115,
    note: "The lagoon's legend. Five stars.",
  },
];

export const RODS = [
  {
    id: "willow",
    name: "Willow Rod",
    price: 0,
    cast: 1.0,
    control: 1.0,
    blurb: "Bendy and honest. Cast ×1.0",
  },
  {
    id: "bamboo",
    name: "Bamboo Rod",
    price: 260,
    cast: 1.22,
    control: 1.18,
    blurb: "Longer casts, steadier lean. Cast ×1.22",
  },
  {
    id: "carbon",
    name: "Carbon Rod",
    price: 720,
    cast: 1.45,
    control: 1.4,
    blurb: "Feather-light, far reach. Cast ×1.45",
  },
];

export const LURES = [
  {
    id: "worm",
    name: "Garden Worm",
    price: 0,
    bite: 1.0,
    rarityBias: 0,
    blurb: "Everything nibbles. Bite ×1.0",
  },
  {
    id: "firefly",
    name: "Firefly Lure",
    price: 190,
    bite: 1.35,
    rarityBias: 0.6,
    blurb: "Glows at dusk. Bite ×1.35, rarer fish",
  },
  {
    id: "prism",
    name: "Prism Spoon",
    price: 540,
    bite: 1.7,
    rarityBias: 1.3,
    blurb: "Flashes deep. Bite ×1.7, much rarer fish",
  },
];

export const LINES = [
  {
    id: "cotton",
    name: "Cotton Line",
    price: 0,
    tolerance: 1.0,
    blurb: "Snaps if you bully it. Tension ×1.0",
  },
  {
    id: "braid",
    name: "Braided Line",
    price: 230,
    tolerance: 1.35,
    blurb: "Forgives a hard reel. Tension ×1.35",
  },
  {
    id: "silksteel",
    name: "Silksteel Line",
    price: 610,
    tolerance: 1.75,
    blurb: "Nearly unbreakable. Tension ×1.75",
  },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[1];
}

export function gearById(list, id) {
  return list.find((g) => g.id === id) || list[0];
}

// Weighted pick: spot and time gate the pool, rarity is the weight,
// and a good lure bends the odds toward the pretty ones.
export function pickSpecies(state, rng) {
  const spot = state.spotId;
  const phase = state.phase;
  let pool = SPECIES.filter(
    (s) => s.spots.includes(spot) && s.times.includes(phase),
  );
  if (pool.length === 0) {
    pool = SPECIES.filter((s) => s.spots.includes(spot));
  }
  if (pool.length === 0) pool = SPECIES.slice();
  const lure = gearById(LURES, state.gear.lure);
  const weights = pool.map((s) => {
    const base = Math.pow(0.42, s.rarity - 1);
    const lureBoost = 1 + lure.rarityBias * (s.rarity - 1) * 0.55;
    return base * lureBoost;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollWeight(species, rng) {
  const [lo, hi] = species.weight;
  // Skew toward the small end; the monsters stay special.
  const t = Math.pow(rng(), 1.35);
  return Math.round((lo + (hi - lo) * t) * 10) / 10;
}

export function valueOf(species, weightKg) {
  return Math.max(4, Math.round(weightKg * species.valuePerKg));
}

export function stars(rarity) {
  return "★".repeat(rarity) + "☆".repeat(Math.max(0, 5 - rarity));
}
