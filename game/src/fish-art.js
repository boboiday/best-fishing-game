// Lanternfin Lagoon — drawing fish so each species reads at a glance.
// Bodies, tails, fins, markings, whiskers, and glow are all procedural.

function bodyDims(species, size) {
  switch (species.body) {
    case "long":
      return { len: size * 2.5, tall: size * 0.72 };
    case "tall":
      return { len: size * 1.85, tall: size * 1.35 };
    case "eel":
      return { len: size * 3.1, tall: size * 0.5 };
    default:
      return { len: size * 2.1, tall: size * 1.0 };
  }
}

function traceBody(ctx, species, size, wiggle) {
  const { len, tall } = bodyDims(species, size);
  const nose = len / 2;
  const tailBase = -len / 2;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(
    nose - len * 0.28,
    -tall * 0.62 + wiggle,
    tailBase + len * 0.3,
    -tall * 0.5 - wiggle,
    tailBase,
    -tall * 0.08,
  );
  ctx.bezierCurveTo(
    tailBase + len * 0.3,
    tall * 0.52 - wiggle,
    nose - len * 0.3,
    tall * 0.6 + wiggle,
    nose,
    0,
  );
  ctx.closePath();
  return { len, tall, nose, tailBase };
}

function drawTail(ctx, species, size, wiggle, alpha) {
  const { len, tall } = bodyDims(species, size);
  const x = -len / 2 + size * 0.08;
  const spread = species.body === "eel" ? tall * 0.7 : tall * 0.95;
  const reach = species.body === "tall" ? size * 0.75 : size * 0.95;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = species.colours.fin;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.quadraticCurveTo(x - reach * 0.7, -spread + wiggle, x - reach, -spread * 1.05 + wiggle);
  ctx.quadraticCurveTo(x - reach * 0.55, wiggle * 0.4, x - reach, spread * 1.05 + wiggle);
  ctx.quadraticCurveTo(x - reach * 0.7, spread + wiggle, x, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFins(ctx, species, size, wiggle, alpha, flap) {
  const { len, tall } = bodyDims(species, size);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = species.colours.fin;
  // Dorsal fin sweeping along the back.
  ctx.beginPath();
  ctx.moveTo(len * 0.18, -tall * 0.42);
  ctx.quadraticCurveTo(-len * 0.05, -tall * (0.95 + flap * 0.18), -len * 0.34, -tall * 0.36 + wiggle);
  ctx.quadraticCurveTo(-len * 0.08, -tall * 0.3, len * 0.18, -tall * 0.42);
  ctx.closePath();
  ctx.fill();
  // Pectoral fin, paddling.
  ctx.beginPath();
  const px = len * 0.16;
  const py = tall * 0.18;
  ctx.moveTo(px, py);
  ctx.quadraticCurveTo(px - size * 0.55, py + size * (0.35 + flap * 0.3), px - size * 0.72, py + size * 0.05);
  ctx.quadraticCurveTo(px - size * 0.3, py - size * 0.12, px, py);
  ctx.closePath();
  ctx.fill();
  // Pelvic fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.08, tall * 0.42);
  ctx.quadraticCurveTo(-len * 0.3, tall * 0.85, -len * 0.42, tall * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMarkings(ctx, species, size, wiggle) {
  const { len, tall } = bodyDims(species, size);
  ctx.save();
  traceBody(ctx, species, size, wiggle);
  ctx.clip();
  ctx.fillStyle = species.colours.mark;
  if (species.pattern === "bands") {
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 4; i += 1) {
      const x = len * 0.28 - i * len * 0.19;
      ctx.beginPath();
      ctx.ellipse(x, 0, size * 0.14, tall * 0.62, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "stripes") {
    ctx.globalAlpha = 0.6;
    for (let i = 0; i < 3; i += 1) {
      const y = -tall * 0.26 + i * tall * 0.26;
      ctx.beginPath();
      ctx.ellipse(-len * 0.05, y, len * 0.42, size * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "spots") {
    ctx.globalAlpha = 0.75;
    const spots = [
      [0.22, -0.18, 0.2], [-0.02, 0.12, 0.26], [-0.26, -0.2, 0.17],
      [0.08, -0.34, 0.13], [-0.36, 0.14, 0.13], [0.34, 0.16, 0.12],
    ];
    for (const [fx, fy, r] of spots) {
      ctx.beginPath();
      ctx.ellipse(len * fx, tall * fy, size * r, size * r * 0.8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "glow") {
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = species.colours.mark;
    ctx.lineWidth = Math.max(2, size * 0.07);
    ctx.beginPath();
    ctx.moveTo(len * 0.42, 0);
    ctx.quadraticCurveTo(0, tall * 0.22, -len * 0.46, wiggle);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const x = len * 0.34 - i * len * 0.15;
      ctx.beginPath();
      ctx.arc(x, -tall * 0.22 + Math.sin(i * 1.7) * size * 0.06, size * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Scale sheen: two soft arcs.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(len * 0.05, -tall * 0.28, len * 0.34, tall * 0.2, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFace(ctx, species, size) {
  const { len, tall } = bodyDims(species, size);
  const eyeX = len * 0.34;
  const eyeY = -tall * 0.14;
  // Gill curve.
  ctx.save();
  ctx.strokeStyle = "rgba(20,30,50,0.35)";
  ctx.lineWidth = Math.max(1.6, size * 0.045);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, tall * 0.42, -1.15, 1.15);
  ctx.stroke();
  // Eye with a bright catchlight.
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, size * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#16233c";
  ctx.beginPath();
  ctx.arc(eyeX + size * 0.03, eyeY, size * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(eyeX + size * 0.06, eyeY - size * 0.04, size * 0.028, 0, Math.PI * 2);
  ctx.fill();
  // Mouth.
  ctx.strokeStyle = "rgba(20,30,50,0.55)";
  ctx.lineWidth = Math.max(1.6, size * 0.05);
  ctx.beginPath();
  ctx.arc(len * 0.47, tall * 0.05, size * 0.1, 0.4, 2.2);
  ctx.stroke();
  if (species.whiskers) {
    ctx.strokeStyle = "rgba(240,230,190,0.9)";
    ctx.lineWidth = Math.max(1.4, size * 0.04);
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, tall * 0.08);
      ctx.quadraticCurveTo(len * 0.62, tall * 0.08 + dir * size * 0.22, len * 0.72, tall * 0.02 + dir * size * 0.42);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Draw one fish centred at (x, y). `size` is roughly its body height
// in pixels; `flip` mirrors it; `swim` is a phase for tail wiggle.
export function drawFish(ctx, species, x, y, size, options = {}) {
  const {
    angle = 0,
    flip = false,
    swim = 0,
    alpha = 1,
    silhouette = false,
    glowBoost = 1,
  } = options;
  const wiggle = Math.sin(swim * 6) * size * 0.06;
  const flap = Math.sin(swim * 6 + 1.2) * 0.5 + 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;

  if (species.glow && !silhouette) {
    const { len } = bodyDims(species, size);
    const halo = ctx.createRadialGradient(0, 0, size * 0.2, 0, 0, len * 0.95);
    halo.addColorStop(0, hexWithAlpha(species.glow, 0.5 * glowBoost));
    halo.addColorStop(1, hexWithAlpha(species.glow, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, len * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTail(ctx, species, size, wiggle, silhouette ? 1 : 0.92);
  drawFins(ctx, species, size, wiggle, silhouette ? 1 : 0.85, flap);

  const { tall } = bodyDims(species, size);
  traceBody(ctx, species, size, wiggle);
  if (silhouette) {
    ctx.fillStyle = "rgba(10,26,48,0.55)";
    ctx.fill();
  } else {
    const grad = ctx.createLinearGradient(0, -tall * 0.6, 0, tall * 0.6);
    grad.addColorStop(0, species.colours.back);
    grad.addColorStop(0.55, mixHint(species));
    grad.addColorStop(1, species.colours.belly);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "rgba(15,28,48,0.35)";
    ctx.lineWidth = Math.max(1.4, size * 0.035);
    ctx.stroke();
    drawMarkings(ctx, species, size, wiggle);
    drawFace(ctx, species, size);
  }
  ctx.restore();
}

function mixHint(species) {
  // A mid-tone between back and belly, pre-picked per pattern family
  // so gradients stay lively without colour maths at draw time.
  if (species.pattern === "glow") return species.colours.fin;
  if (species.pattern === "spots") return species.colours.belly;
  return species.colours.back;
}

export function hexWithAlpha(hex, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

// A little species portrait for cards and the log.
export function drawFishPortrait(ctx, species, x, y, size, swim = 0) {
  drawFish(ctx, species, x, y, size, { swim, angle: -0.06 });
}
