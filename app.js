const PHOTOS = [
  { id: "01", w: 1400, h: 934 },
  { id: "02", w: 1400, h: 934 },
  { id: "03", w: 1400, h: 1106 },
  { id: "04", w: 1400, h: 934 },
  { id: "05", w: 1400, h: 934 },
  { id: "06", w: 904, h: 1400 },
  { id: "07", w: 1400, h: 934 },
  { id: "08", w: 1400, h: 934 },
  { id: "09", w: 1090, h: 1318 },
  { id: "10", w: 1400, h: 934 },
  { id: "11", w: 1400, h: 790 },
  { id: "12", w: 1400, h: 790 },
  { id: "13", w: 1400, h: 790 },
  { id: "14", w: 1400, h: 790 },
  { id: "15", w: 1400, h: 790 },
  { id: "16", w: 1400, h: 790 },
  { id: "17", w: 1400, h: 790 },
  { id: "18", w: 1400, h: 790 },
  { id: "19", w: 1400, h: 1138 },
  { id: "20", w: 934, h: 1400 },
  { id: "21", w: 1400, h: 934 },
  { id: "22", w: 1400, h: 934 },
  { id: "23", w: 1400, h: 934 },
  { id: "24", w: 1400, h: 934 },
  { id: "25", w: 1400, h: 934 },
  { id: "26", w: 1400, h: 934 },
  { id: "27", w: 1400, h: 934 },
  { id: "28", w: 1400, h: 934 },
  { id: "29", w: 1400, h: 934 },
  { id: "30", w: 1400, h: 934 },
  { id: "31", w: 1400, h: 934 },
  { id: "32", w: 1400, h: 934 },
  { id: "33", w: 1050, h: 1400 },
  { id: "34", w: 1050, h: 1400 },
  { id: "35", w: 1400, h: 934 },
  { id: "36", w: 1400, h: 934 },
  { id: "37", w: 1400, h: 934 },
  { id: "38", w: 1400, h: 934 },
  { id: "39", w: 1400, h: 934 },
  { id: "40", w: 1400, h: 934 },
  { id: "41", w: 1400, h: 934 },
  { id: "42", w: 1400, h: 934 },
  { id: "43", w: 1400, h: 934 },
  { id: "44", w: 1400, h: 934 },
  { id: "45", w: 1400, h: 934 },
  { id: "46", w: 1400, h: 934 },
  { id: "47", w: 1400, h: 934 },
  { id: "48", w: 1400, h: 934 },
  { id: "49", w: 1400, h: 934 },
  { id: "50", w: 1400, h: 934 },
];

const PHOTO_BY_ID = Object.fromEntries(PHOTOS.map((photo) => [photo.id, photo]));

// 10×5 torus. Orthogonal neighbors never share a subject, including across the wrap.
const WALL_ORDER = [
  "43", "12", "21", "42", "10", "29", "50", "23", "09", "28",
  "19", "39", "26", "18", "30", "38", "08", "41", "13", "33",
  "15", "20", "31", "45", "36", "34", "17", "35", "05", "47",
  "46", "01", "14", "25", "49", "32", "48", "06", "04", "27",
  "22", "07", "40", "03", "24", "16", "37", "02", "44", "11",
];

const COLS = 10;
const ROWS = 5;
const EXPLODE_AT = 2.15;

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const intro = document.getElementById("intro");
const introVideo = document.getElementById("intro-video");
const introSkip = document.getElementById("intro-skip");
const introSound = document.getElementById("intro-sound");
const wheelStage = document.getElementById("wheel-stage");
const wheel = document.getElementById("wheel");
const wall = document.getElementById("wall");
const viewer = document.getElementById("viewer");
const viewerFlow = document.getElementById("viewer-flow");
const viewerCount = document.getElementById("viewer-count");
const viewerClose = document.getElementById("viewer-close");
const viewerPrev = document.getElementById("viewer-prev");
const viewerNext = document.getElementById("viewer-next");
const viewerStage = document.getElementById("viewer-stage");

let introDone = false;
let wheelStarted = false;
let wallReady = false;
let viewerIndex = 0;
let drag = null;
let wallDrag = null;
let camX = 0;
let camY = -72;
let velX = 0;
let velY = 0;
let wallFrame = 0;
let lastWallTime = 0;
let spinAngle = 0;
let spinSpeed = 0;
let wheelFrame = 0;
let exploding = false;
let wheelPhase = "idle";
let phaseStarted = 0;
let lastWheelTime = 0;
let settleLayer = null;
let settleCards = [];
let openFromAngle = 0;
let openToAngle = 0;
let openFromRadius = 1;
let openFromTilt = -16;
let openFromScale = 1;
let openFromFace = 0;
let wheelFace = 0;
let wheelRadiusScale = 1;
let wheelTilt = -16;
let wheelCardScale = 1;
const tiles = new Map();
const thumbLoads = new Map();

function thumbSrc(id) {
  return `photos/${id}.jpg`;
}

function loadThumb(id) {
  if (thumbLoads.has(id)) return thumbLoads.get(id);
  const pending = new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    const done = () => resolve(img);
    img.onload = () => {
      if (typeof img.decode === "function") img.decode().then(done).catch(done);
      else done();
    };
    img.onerror = done;
    img.src = thumbSrc(id);
  });
  thumbLoads.set(id, pending);
  return pending;
}

function showTilePhoto(tile, photo) {
  tile.dataset.id = photo.id;
  if (tile.dataset.shown === photo.id) return;
  tile.dataset.pending = photo.id;
  loadThumb(photo.id).then(() => {
    if (tile.dataset.pending !== photo.id) return;
    const img = tile.querySelector("img");
    const src = thumbSrc(photo.id);
    if (img.getAttribute("src") !== src) img.src = src;
    tile.dataset.id = photo.id;
    tile.dataset.shown = photo.id;
    tile.setAttribute("aria-label", `Open photograph ${photo.id}`);
  });
}

function fullSrc(id) {
  return `photos/full/${id}.jpg`;
}

function wrapIndex(value, size) {
  return ((value % size) + size) % size;
}

function photoAt(col, row) {
  const c = wrapIndex(col, COLS);
  const r = wrapIndex(row, ROWS);
  return PHOTO_BY_ID[WALL_ORDER[r * COLS + c]];
}

function preloadPhotos() {
  return Promise.all(WALL_ORDER.map((id) => loadThumb(id)));
}

function metrics() {
  const phone = window.innerWidth < 700;
  const visible = phone ? 2.12 : window.innerWidth < 1100 ? 3.15 : 4.15;
  const gap = phone ? 8 : 12;
  const cellW = window.innerWidth / visible;
  const cellH = cellW * (phone ? 1.22 : 0.78);
  return { cellW, cellH, gap };
}

function tileKey(col, row) {
  return `${col}:${row}`;
}

function layoutWall() {
  const { cellW, cellH, gap } = metrics();
  const pad = 1;
  const c0 = Math.floor(camX / cellW) - pad;
  const r0 = Math.floor(camY / cellH) - pad;
  const c1 = Math.ceil((camX + window.innerWidth) / cellW) + pad;
  const r1 = Math.ceil((camY + window.innerHeight) / cellH) + pad;
  const seen = new Set();

  for (let row = r0; row <= r1; row += 1) {
    for (let col = c0; col <= c1; col += 1) {
      const key = tileKey(col, row);
      seen.add(key);
      let tile = tiles.get(key);
      const photo = photoAt(col, row);
      if (!tile) {
        tile = document.createElement("button");
        tile.type = "button";
        tile.className = "wall-tile";
        const img = document.createElement("img");
        img.alt = "";
        img.decoding = "sync";
        img.draggable = false;
        tile.appendChild(img);
        tile.addEventListener("click", () => {
          if (tile.dataset.dragged === "1") return;
          openViewer(WALL_ORDER.indexOf(tile.dataset.id));
        });
        wall.appendChild(tile);
        tiles.set(key, tile);
      }
      showTilePhoto(tile, photo);
      const x = col * cellW - camX + gap / 2;
      const y = row * cellH - camY + gap / 2;
      tile.style.width = `${cellW - gap}px`;
      tile.style.height = `${cellH - gap}px`;
      tile.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      tile.hidden = false;
    }
  }

  tiles.forEach((tile, key) => {
    if (!seen.has(key)) {
      tile.remove();
      tiles.delete(key);
    }
  });
}

function project(velocity) {
  const deceleration = 0.992;
  return (velocity / 1000) * deceleration / (1 - deceleration);
}

function tickWall(now) {
  if (!wallReady || !viewer.hidden) {
    wallFrame = 0;
    return;
  }
  const dt = Math.min(32, now - (lastWallTime || now));
  lastWallTime = now;
  if (!wallDrag) {
    camX += velX * (dt / 1000);
    camY += velY * (dt / 1000);
    const decay = Math.exp(-dt / 420);
    velX *= decay;
    velY *= decay;
    if (Math.abs(velX) < 4) velX = 0;
    if (Math.abs(velY) < 4) velY = 0;
  }
  layoutWall();
  if (wallDrag || velX || velY) {
    wallFrame = requestAnimationFrame(tickWall);
  } else {
    wallFrame = 0;
  }
}

function kickWall() {
  if (!wallFrame) {
    lastWallTime = 0;
    wallFrame = requestAnimationFrame(tickWall);
  }
}

function revealWall() {
  wallReady = true;
  wall.style.opacity = "1";
  wall.classList.remove("is-awaiting", "is-filling");
  document.body.classList.remove("is-intro", "is-wheel", "is-arriving");
  document.body.classList.add("is-wall", "is-ready");
  layoutWall();
  wall.focus({ preventScroll: true });
}

function easeOut(t) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - (1 - x) ** 3;
}

function easeInOut(t) {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

function adj3(m) {
  return [
    m[4] * m[8] - m[5] * m[7],
    m[2] * m[7] - m[1] * m[8],
    m[1] * m[5] - m[2] * m[4],
    m[5] * m[6] - m[3] * m[8],
    m[0] * m[8] - m[2] * m[6],
    m[2] * m[3] - m[0] * m[5],
    m[3] * m[7] - m[4] * m[6],
    m[1] * m[6] - m[0] * m[7],
    m[0] * m[4] - m[1] * m[3],
  ];
}

function multmm(a, b) {
  const out = new Array(9);
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      let sum = 0;
      for (let k = 0; k < 3; k += 1) sum += a[3 * i + k] * b[3 * k + j];
      out[3 * i + j] = sum;
    }
  }
  return out;
}

function multmv(m, v) {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

function basisToPoints(x1, y1, x2, y2, x3, y3, x4, y4) {
  const m = [x1, x2, x3, y1, y2, y3, 1, 1, 1];
  const v = multmv(adj3(m), [x4, y4, 1]);
  return multmm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}

function quadMatrix(width, height, quad) {
  const source = basisToPoints(0, 0, width, 0, width, height, 0, height);
  const dest = basisToPoints(quad[0].x, quad[0].y, quad[1].x, quad[1].y, quad[2].x, quad[2].y, quad[3].x, quad[3].y);
  const transform = multmm(dest, adj3(source));
  for (let i = 0; i < 9; i += 1) transform[i] /= transform[8];
  return [
    transform[0], transform[3], 0, transform[6],
    transform[1], transform[4], 0, transform[7],
    0, 0, 1, 0,
    transform[2], transform[5], 0, transform[8],
  ];
}

function cardQuad(card) {
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  const read = () => [[0, 0], [width, 0], [width, height], [0, height]].map(([x, y]) => {
    const dot = document.createElement("i");
    dot.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:1px;height:1px;margin:-0.5px 0 0 -0.5px;pointer-events:none;`;
    card.appendChild(dot);
    const rect = dot.getBoundingClientRect();
    dot.remove();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  });
  read();
  return read();
}

function rectQuad(x, y, w, h) {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

function lerpQuad(from, to, p) {
  return from.map((point, index) => ({
    x: point.x + (to[index].x - point.x) * p,
    y: point.y + (to[index].y - point.y) * p,
  }));
}

function spreadQuad(from, to, travel, grow) {
  const start = quadBounds(from);
  const end = quadBounds(to);
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const ax = start.x + start.w / 2;
  const ay = start.y + start.h / 2;
  const bx = end.x + end.w / 2;
  const by = end.y + end.h / 2;
  const r0 = Math.hypot(ax - cx, ay - cy);
  const r1 = Math.hypot(bx - cx, by - cy);
  let a0 = Math.atan2(ay - cy, ax - cx);
  let a1 = Math.atan2(by - cy, bx - cx);
  let delta = a1 - a0;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  const angle = a0 + delta * travel;
  const radius = r0 + (r1 - r0) * travel;
  const width = start.w + (end.w - start.w) * grow;
  const height = start.h + (end.h - start.h) * grow;
  return rectQuad(
    cx + Math.cos(angle) * radius - width / 2,
    cy + Math.sin(angle) * radius - height / 2,
    width,
    height
  );
}

function wheelMetrics() {
  const phone = window.innerWidth < 700;
  const cardW = phone ? Math.min(78, window.innerWidth * 0.2) : Math.min(118, window.innerWidth * 0.078);
  const cardH = cardW * 1.28;
  const radius = phone ? Math.min(window.innerWidth * 0.42, 168) : Math.min(window.innerWidth * 0.28, 400);
  const count = phone ? 18 : 30;
  return { cardW, cardH, radius, count, tilt: -16 };
}

function landingSlots() {
  const slots = slotRects().filter(slotOnScreen);
  const seen = new Set();
  const unique = [];
  slots.forEach((slot) => {
    if (seen.has(slot.id)) return;
    seen.add(slot.id);
    unique.push(slot);
  });
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  unique.sort((a, b) => {
    const angle = (slot) => Math.atan2(slot.x + slot.w / 2 - cx, slot.y + slot.h / 2 - cy);
    return angle(a) - angle(b);
  });
  return unique;
}

function wheelIds() {
  const landers = landingSlots().map((slot) => slot.id);
  const seen = new Set(landers);
  const extras = WALL_ORDER.filter((id) => !seen.has(id));
  const base = window.innerWidth < 700 ? 18 : 30;
  const count = Math.min(WALL_ORDER.length, Math.max(base, landers.length));
  if (!landers.length) return WALL_ORDER.slice(0, count);

  const ids = [];
  const extraCount = Math.max(0, count - landers.length);
  let extraIndex = 0;
  landers.forEach((id, index) => {
    ids.push(id);
    const extrasHere =
      Math.floor(((index + 1) * extraCount) / landers.length) -
      Math.floor((index * extraCount) / landers.length);
    for (let step = 0; step < extrasHere; step += 1) ids.push(extras[extraIndex++]);
  });
  while (ids.length < count && extraIndex < extras.length) ids.push(extras[extraIndex++]);
  return ids;
}

function buildWheel() {
  const { cardW, cardH, radius } = wheelMetrics();
  const ids = wheelIds();
  wheel.replaceChildren();
  wheel.style.transition = "";
  wheel.style.opacity = "1";
  wheel.style.setProperty("--card-w", `${cardW}px`);
  wheel.style.setProperty("--card-h", `${cardH}px`);
  ids.forEach((id, index) => {
    const card = document.createElement("div");
    card.className = "wheel-card";
    card.style.setProperty("--card-w", `${cardW}px`);
    card.style.setProperty("--card-h", `${cardH}px`);
    const angle = (index / ids.length) * 360;
    card.dataset.id = id;
    card.dataset.angle = String(angle);
    card.dataset.radius = String(radius);
    card.style.transform = `rotateY(${angle}deg) translateZ(0px) scale(0.42)`;
    card.style.opacity = "0";
    const front = document.createElement("img");
    front.src = thumbSrc(id);
    front.alt = "";
    front.draggable = false;
    const back = document.createElement("img");
    back.className = "back";
    back.src = thumbSrc(id);
    back.alt = "";
    back.draggable = false;
    card.append(front, back);
    wheel.appendChild(card);
  });
}

function openMetrics() {
  const phone = window.innerWidth < 700;
  return {
    radius: phone ? 1.14 : 1.34,
    tilt: phone ? -9 : -8,
    scale: 1,
    face: 0,
  };
}

function renderWheel(radiusScale, tilt, cardScale, cardOpacity, faceAmount = wheelFace) {
  const radius = wheelMetrics().radius * radiusScale;
  wheelFace = faceAmount;
  wheelRadiusScale = radiusScale;
  wheelTilt = tilt;
  wheelCardScale = cardScale;
  wheel.style.transform = `rotateX(${tilt}deg) rotateY(${spinAngle}deg)`;
  wheel.querySelectorAll(".wheel-card").forEach((card) => {
    const angle = Number(card.dataset.angle);
    card.dataset.radius = String(radius);
    card.style.transform = `rotateY(${angle}deg) translateZ(${radius}px) scale(${cardScale})`;
    card.style.opacity = String(cardOpacity);
  });
}

function ringPoint(spin, angle, radius, tilt) {
  const theta = ((spin + angle) * Math.PI) / 180;
  const tiltRad = (tilt * Math.PI) / 180;
  const depth = Math.cos(theta) * radius;
  const persp = window.innerWidth < 700 ? 920 : 1280;
  const scale = persp / Math.max(240, persp - depth * Math.cos(tiltRad));
  return {
    x: window.innerWidth / 2 + Math.sin(theta) * radius * scale,
    y: window.innerHeight / 2 - Math.sin(tiltRad) * depth * scale,
    facing: Math.cos(theta),
  };
}

function arrivalCost(radiusScale, tilt) {
  const ids = wheelIds();
  const radius = wheelMetrics().radius * radiusScale;
  const slots = landingSlots();
  let best = Infinity;
  for (let step = 0; step < 360; step += 6) {
    let cost = 0;
    slots.forEach((slot) => {
      const index = ids.indexOf(slot.id);
      if (index < 0) {
        cost += 640;
        return;
      }
      const point = ringPoint(step, (index / ids.length) * 360, radius, tilt);
      cost += Math.hypot(slot.x + slot.w / 2 - point.x, slot.y + slot.h / 2 - point.y);
      if (Math.abs(point.facing) < 0.18) cost += 260;
    });
    if (cost < best) best = cost;
  }
  return best;
}

function chooseArrival() {
  const opened = openMetrics();
  const { cellW, cellH } = metrics();
  const baseY = -72;
  const steps = window.innerWidth < 700 ? 5 : 7;
  let best = { x: 0, y: baseY, cost: Infinity };
  for (let ix = 0; ix < steps; ix += 1) {
    for (let iy = 0; iy < steps; iy += 1) {
      camX = ((ix / (steps - 1)) - 0.5) * cellW;
      camY = baseY + ((iy / (steps - 1)) - 0.5) * cellH;
      const cost = arrivalCost(opened.radius, opened.tilt);
      if (cost < best.cost) best = { x: camX, y: camY, cost };
    }
  }
  camX = best.x;
  camY = best.y;
}

function bestSpinTarget() {
  const slots = landingSlots();
  const cards = [...wheel.querySelectorAll(".wheel-card")].map((card) => ({
    id: card.dataset.id,
    angle: Number(card.dataset.angle),
  }));
  const opened = openMetrics();
  const radius = wheelMetrics().radius * opened.radius;
  let best = spinAngle - 28;
  let bestCost = Infinity;
  for (let step = 0; step <= 360; step += 1.5) {
    const spin = spinAngle - step;
    let cost = step * 0.22;
    let matched = 0;
    slots.forEach((slot) => {
      const card = cards.find((item) => item.id === slot.id);
      if (!card) return;
      const point = ringPoint(spin, card.angle, radius, opened.tilt);
      cost += Math.hypot(slot.x + slot.w / 2 - point.x, slot.y + slot.h / 2 - point.y);
      if (Math.abs(point.facing) < 0.16) cost += 340;
      matched += 1;
    });
    if (matched && cost < bestCost) {
      bestCost = cost;
      best = spin;
    }
  }
  return best;
}

function quadArea(quad) {
  let area = 0;
  for (let i = 0; i < 4; i += 1) {
    const point = quad[i];
    const next = quad[(i + 1) % 4];
    area += point.x * next.y - next.x * point.y;
  }
  return area / 2;
}

function quadBounds(quad) {
  const xs = quad.map((point) => point.x);
  const ys = quad.map((point) => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

function openedPhotoQuad(quad) {
  const bounds = quadBounds(quad);
  const center = quadCenter(quad);
  const width = Math.max(28, bounds.w);
  const height = Math.max(28, bounds.h);
  const dx = center.x - window.innerWidth / 2;
  const dy = center.y - window.innerHeight / 2;
  const dist = Math.hypot(dx, dy) || 1;
  const push = window.innerWidth < 700 ? 8 : 12;
  return rectQuad(
    center.x + (dx / dist) * push - width / 2,
    center.y + (dy / dist) * push - height / 2,
    width,
    height
  );
}

function holdPhotoQuad(openQuad, slot) {
  const bounds = quadBounds(openQuad);
  return rectQuad(
    slot.x + slot.w / 2 - bounds.w / 2,
    slot.y + slot.h / 2 - bounds.h / 2,
    bounds.w,
    bounds.h
  );
}

function exitPhotoQuad(quad) {
  const center = quadCenter(quad);
  const bounds = quadBounds(quad);
  const dx = center.x - window.innerWidth / 2;
  const dy = center.y - window.innerHeight / 2;
  const dist = Math.hypot(dx, dy) || 1;
  const push = Math.max(window.innerWidth, window.innerHeight) * 0.46;
  return rectQuad(
    center.x + (dx / dist) * push - bounds.w / 2,
    center.y + (dy / dist) * push - bounds.h / 2,
    bounds.w,
    bounds.h
  );
}

function orientedQuad(quad, area) {
  return area < 0 ? [quad[1], quad[0], quad[3], quad[2]] : quad;
}

function slotRects() {
  const { cellW, cellH, gap } = metrics();
  const pad = 2;
  const c0 = Math.floor(camX / cellW) - pad;
  const r0 = Math.floor(camY / cellH) - pad;
  const c1 = Math.ceil((camX + window.innerWidth) / cellW) + pad;
  const r1 = Math.ceil((camY + window.innerHeight) / cellH) + pad;
  const slots = [];
  for (let row = r0; row <= r1; row += 1) {
    for (let col = c0; col <= c1; col += 1) {
      slots.push({
        id: photoAt(col, row).id,
        x: col * cellW - camX + gap / 2,
        y: row * cellH - camY + gap / 2,
        w: cellW - gap,
        h: cellH - gap,
      });
    }
  }
  return slots;
}

function quadCenter(quad) {
  return {
    x: (quad[0].x + quad[1].x + quad[2].x + quad[3].x) / 4,
    y: (quad[0].y + quad[1].y + quad[2].y + quad[3].y) / 4,
  };
}

function slotOnScreen(slot) {
  return slot.x < window.innerWidth && slot.y < window.innerHeight && slot.x + slot.w > 0 && slot.y + slot.h > 0;
}

function beginSettle() {
  if (wheelPhase === "settling") return;
  wheelPhase = "settling";
  exploding = true;
  intro.hidden = true;
  intro.classList.remove("is-yielding");
  wheelStage.classList.add("is-opening", "is-settling");
  renderWheel(wheelRadiusScale, wheelTilt, wheelCardScale, 1, wheelFace);

  const cards = [...wheel.querySelectorAll(".wheel-card")];
  const samples = cards.map((card) => {
    const quad = cardQuad(card);
    const center = quadCenter(quad);
    const bounds = quadBounds(quad);
    return {
      card,
      quad,
      id: card.dataset.id,
      x: center.x,
      y: center.y,
      area: quadArea(quad),
      span: bounds.w,
    };
  });
  layoutWall();
  wall.classList.add("is-awaiting");
  wall.style.opacity = "1";

  const slots = slotRects();
  const usedCards = new Set();
  const claimedSlots = new Set();
  settleLayer = document.createElement("div");
  settleLayer.className = "settle-layer";
  settleCards = [];

  function addSettleCard(spec) {
    const clone = document.createElement("div");
    clone.className = "settle-card";
    clone.style.zIndex = String(spec.z);
    const img = document.createElement("img");
    img.src = thumbSrc(spec.id);
    img.alt = "";
    clone.appendChild(img);
    settleLayer.appendChild(clone);
    settleCards.push({ ...spec, el: clone });
  }

  function cardScore(sample, slot) {
    const dist = Math.hypot(slot.x + slot.w / 2 - sample.x, slot.y + slot.h / 2 - sample.y);
    const facePenalty = Math.abs(sample.area) < 400 || sample.span < 10 ? 1200 : 0;
    return dist + facePenalty;
  }

  slots.forEach((slot, slotIndex) => {
    if (!slotOnScreen(slot)) return;
    let best = null;
    samples.forEach((sample, sampleIndex) => {
      if (sample.id !== slot.id || usedCards.has(sampleIndex)) return;
      const score = cardScore(sample, slot);
      if (!best || score < best.score) best = { sample, sampleIndex, score };
    });
    if (!best || Math.abs(best.sample.area) < 48 || best.sample.span < 6) return;
    usedCards.add(best.sampleIndex);
    claimedSlots.add(slotIndex);
    const startQuad = orientedQuad(best.sample.quad, best.sample.area);
    const openQuad = openedPhotoQuad(startQuad);
    addSettleCard({
      id: slot.id,
      z: 20 + Math.round(best.sample.y),
      startW: best.sample.card.offsetWidth,
      startH: best.sample.card.offsetHeight,
      endW: slot.w,
      endH: slot.h,
      startQuad,
      openQuad,
      holdQuad: holdPhotoQuad(openQuad, slot),
      endQuad: rectQuad(slot.x, slot.y, slot.w, slot.h),
      fade: false,
      spawn: false,
      landed: true,
    });
  });

  samples.forEach((sample, sampleIndex) => {
    if (usedCards.has(sampleIndex)) return;
    const startQuad = orientedQuad(sample.quad, sample.area);
    const openQuad = openedPhotoQuad(startQuad);
    addSettleCard({
      id: sample.id,
      z: 2,
      startW: sample.card.offsetWidth,
      startH: sample.card.offsetHeight,
      endW: sample.card.offsetWidth,
      endH: sample.card.offsetHeight,
      startQuad,
      openQuad,
      exitQuad: exitPhotoQuad(openQuad),
      endQuad: openQuad,
      fade: true,
      spawn: false,
      landed: false,
    });
  });

  document.body.appendChild(settleLayer);
  wheel.style.opacity = "0";
  markSettleTiles();
  settleCards.forEach((card) => paintSettleCard(card, 0));
  phaseStarted = performance.now();
}

function markSettleTiles() {
  const claimed = settleCards.filter((card) => card.landed).map((card) => card.endQuad[0]);
  tiles.forEach((tile) => {
    const rect = tile.getBoundingClientRect();
    const landing = claimed.some((point) => Math.abs(point.x - rect.left) < 1.5 && Math.abs(point.y - rect.top) < 1.5);
    tile.classList.toggle("is-landing", landing);
    tile.classList.toggle("is-emerging", !landing);
  });
}

function paintSettleCard(card, p) {
  if (card.fade) {
    const unfurl = easeInOut(Math.min(1, p / 0.16));
    const leave = easeInOut(Math.min(1, Math.max(0, (p - 0.18) / 0.36)));
    const opened = lerpQuad(card.startQuad, card.openQuad, unfurl);
    const quad = lerpQuad(opened, card.exitQuad, leave);
    const width = card.startW;
    const height = card.startH;
    const matrix = quadMatrix(Math.max(width, 1), Math.max(height, 1), quad);
    card.el.style.width = `${width}px`;
    card.el.style.height = `${height}px`;
    card.el.style.transform = `matrix3d(${matrix.join(",")})`;
    card.el.style.opacity = String(1 - leave);
    card.el.style.zIndex = "2";
    card.el.style.boxShadow = `0 ${14 - 14 * leave}px ${32 - 18 * leave}px rgba(22, 21, 19, ${0.08 * (1 - leave)})`;
    return;
  }
  const unfurl = easeInOut(Math.min(1, p / 0.16));
  const travel = easeInOut(Math.min(1, Math.max(0, (p - 0.14) / 0.78)));
  const opened = lerpQuad(card.startQuad, card.openQuad, unfurl);
  const quad = travel <= 0 ? opened : spreadQuad(card.openQuad, card.endQuad, travel, travel);
  const width = travel <= 0 ? card.startW : quadBounds(quad).w;
  const height = travel <= 0 ? card.startH : quadBounds(quad).h;
  const matrix = quadMatrix(Math.max(width, 1), Math.max(height, 1), quad);
  card.el.style.width = `${width}px`;
  card.el.style.height = `${height}px`;
  card.el.style.transform = `matrix3d(${matrix.join(",")})`;
  card.el.style.opacity = "1";
  card.el.style.zIndex = String(24 + Math.round(quadCenter(quad).y / 6));
  card.el.style.boxShadow = `0 ${14 - 14 * travel}px ${32 - 24 * travel}px rgba(22, 21, 19, ${0.08 - 0.08 * travel})`;
}

function revealEmerging(p) {
  const emerge = easeInOut(Math.max(0, Math.min(1, (p - 0.72) / 0.2)));
  const seated = p >= 0.92;
  tiles.forEach((tile) => {
    if (tile.classList.contains("is-emerging")) tile.style.opacity = String(emerge);
    if (tile.classList.contains("is-landing")) tile.style.opacity = seated ? "1" : "0";
  });
}

function renderSettle(now) {
  const p = Math.min(1, (now - phaseStarted) / 4000);
  settleCards.forEach((card) => paintSettleCard(card, p));
  revealEmerging(p);
  if (p > 0.86) document.body.classList.add("is-arriving");
  if (p >= 1) finishSettle();
}

function finishSettle() {
  if (wheelPhase === "done") return;
  wheelPhase = "done";
  layoutWall();
  settleCards.forEach((card) => paintSettleCard(card, 1));
  wall.classList.remove("is-awaiting");
  wall.classList.add("is-revealing");
  document.body.classList.add("is-arriving");
  if (settleLayer) settleLayer.remove();
  settleLayer = null;
  settleCards = [];
  wheelStage.hidden = true;
  wheelStage.classList.remove("is-leaving", "is-in", "is-settling", "is-opening", "is-solid");
  tiles.forEach((tile) => {
    tile.style.opacity = "";
  });
  window.setTimeout(() => {
    wall.classList.remove("is-revealing", "is-filling");
    tiles.forEach((tile) => tile.classList.remove("is-landing", "is-emerging"));
    revealWall();
  }, 640);
}

function tickWheel(now) {
  if (!wheelStarted || wheelPhase === "idle" || wheelPhase === "done") {
    wheelFrame = 0;
    return;
  }
  const dt = Math.min(32, now - (lastWheelTime || now));
  lastWheelTime = now;

  if (wheelPhase === "forming") {
    const local = now - phaseStarted;
    const p = easeOut((local - 240) / 1560);
    const fade = easeOut((local - 240) / 720);
    spinSpeed = 6 + p * 20;
    spinAngle -= spinSpeed * (dt / 1000);
    renderWheel(0.16 + 0.84 * p, wheelMetrics().tilt, 0.48 + 0.52 * p, fade, 0);
    if (local > 980) intro.classList.add("is-yielding");
    if (local >= 2040) {
      intro.hidden = true;
      intro.classList.remove("is-yielding");
      wheelStage.classList.add("is-solid");
      wheelPhase = "spinning";
      phaseStarted = now;
    }
  } else if (wheelPhase === "spinning") {
    spinSpeed = 26;
    spinAngle -= spinSpeed * (dt / 1000);
    renderWheel(1, wheelMetrics().tilt, 1, 1, 0);
    if (now - phaseStarted >= 3200) {
      wheelPhase = "opening";
      phaseStarted = now;
      openFromAngle = spinAngle;
      openToAngle = bestSpinTarget();
      openFromRadius = wheelRadiusScale;
      openFromTilt = wheelTilt;
      openFromScale = wheelCardScale;
      openFromFace = wheelFace;
      wheelStage.classList.add("is-opening");
    }
  } else if (wheelPhase === "opening") {
    const raw = Math.min(1, (now - phaseStarted) / 2400);
    const turn = easeInOut(raw);
    const open = easeInOut(raw);
    const opened = openMetrics();
    spinSpeed = 26 * (1 - turn);
    spinAngle = openFromAngle + (openToAngle - openFromAngle) * turn;
    renderWheel(
      openFromRadius + (opened.radius - openFromRadius) * open,
      openFromTilt + (opened.tilt - openFromTilt) * open,
      openFromScale + (opened.scale - openFromScale) * open,
      1,
      openFromFace + (opened.face - openFromFace) * open
    );
    if (raw >= 1) beginSettle();
  } else if (wheelPhase === "settling") {
    renderSettle(now);
  }

  if (wheelPhase !== "done") wheelFrame = requestAnimationFrame(tickWheel);
  else wheelFrame = 0;
}

function startWheel() {
  if (wheelStarted) return;
  wheelStarted = true;
  introVideo.pause();

  if (reduceMotion) {
    intro.hidden = true;
    revealWall();
    return;
  }

  document.body.classList.remove("is-intro");
  document.body.classList.add("is-wheel");
  chooseArrival();
  layoutWall();
  buildWheel();
  wheelStage.hidden = false;
  wheelStage.classList.add("is-in");
  spinAngle = 0;
  spinSpeed = 0;
  wheelStage.classList.remove("is-solid", "is-opening", "is-settling");
  wheelFace = 0;
  renderWheel(0.16, wheelMetrics().tilt, 0.48, 0, 0);
  wheelPhase = "forming";
  phaseStarted = performance.now();
  lastWheelTime = 0;
  wheelFrame = requestAnimationFrame(tickWheel);
}

function watchExplosion() {
  if (wheelStarted || introDone) return;
  if (introVideo.currentTime >= EXPLODE_AT) {
    startWheel();
    return;
  }
  requestAnimationFrame(watchExplosion);
}

function finishIntro() {
  if (introDone || wallReady) return;
  introDone = true;
  introVideo.pause();
  intro.classList.add("is-leaving");
  wheelPhase = "done";
  if (wheelFrame) cancelAnimationFrame(wheelFrame);
  wheelFrame = 0;
  if (settleLayer) settleLayer.remove();
  settleLayer = null;
  settleCards = [];
  document.body.classList.remove("is-intro", "is-wheel");
  window.setTimeout(() => {
    intro.hidden = true;
    wheelStage.hidden = true;
  }, reduceMotion ? 180 : 420);
  wall.style.opacity = "1";
  revealWall();
}

function startIntro() {
  preloadPhotos();
  layoutWall();

  if (reduceMotion) {
    finishIntro();
    return;
  }

  const play = introVideo.play();
  if (play && typeof play.catch === "function") {
    play.catch(() => {
      introSkip.textContent = "Play";
    });
  }

  introVideo.addEventListener("ended", () => {
    if (!wheelStarted) startWheel();
  });
  introVideo.addEventListener("error", finishIntro);
  requestAnimationFrame(watchExplosion);

  window.setTimeout(() => {
    if (!wheelStarted && introVideo.paused && introVideo.currentTime === 0) {
      introSkip.textContent = "Play";
    }
  }, 900);
}

introSkip.addEventListener("click", () => {
  if (introSkip.textContent === "Play") {
    introSkip.textContent = "Enter";
    introVideo.play().catch(() => finishIntro());
    return;
  }
  finishIntro();
});

introSound.addEventListener("click", () => {
  const nextMuted = !introVideo.muted;
  introVideo.muted = nextMuted;
  introSound.textContent = nextMuted ? "Sound off" : "Sound on";
  introSound.setAttribute("aria-pressed", String(!nextMuted));
  if (!nextMuted) {
    introVideo.play().catch(() => {});
  }
});

function cardOffset(index, active, dragX) {
  const delta = index - active;
  const compact = window.innerWidth < 700;
  const spread = compact ? window.innerWidth * 0.72 : Math.min(window.innerWidth * 0.46, 640);
  const x = delta * spread + dragX;
  const depth = Math.min(Math.abs(delta), 2);
  const rotate = compact ? 0 : delta === 0 ? dragX * -0.015 : delta < 0 ? 38 : -38;
  const scale = delta === 0 ? 1 : compact ? 0.92 : 0.72;
  const opacity = compact ? (delta === 0 ? 1 : 0) : Math.abs(delta) > 2 ? 0 : 1 - depth * 0.22;
  return { x, rotate, scale, opacity, z: 10 - Math.abs(delta) };
}

function renderViewer() {
  viewerFlow.replaceChildren();
  WALL_ORDER.forEach((id, index) => {
    const delta = Math.min(
      Math.abs(index - viewerIndex),
      WALL_ORDER.length - Math.abs(index - viewerIndex)
    );
    if (delta > 2) return;
    const card = document.createElement("figure");
    card.className = "viewer-card";
    card.dataset.index = String(index);
    const img = document.createElement("img");
    img.src = fullSrc(id);
    img.alt = "";
    img.draggable = false;
    card.appendChild(img);
    viewerFlow.appendChild(card);
  });
  layoutViewer(0);
  viewerCount.textContent = `${String(viewerIndex + 1).padStart(2, "0")}  /  ${String(WALL_ORDER.length).padStart(2, "0")}`;
}

function layoutViewer(dragX) {
  const cards = viewerFlow.querySelectorAll(".viewer-card");
  cards.forEach((card) => {
    const index = Number(card.dataset.index);
    let visual = index;
    const half = WALL_ORDER.length / 2;
    if (index - viewerIndex > half) visual = index - WALL_ORDER.length;
    if (viewerIndex - index > half) visual = index + WALL_ORDER.length;
    const pos = cardOffset(visual, viewerIndex, dragX);
    card.style.opacity = String(pos.opacity);
    card.style.zIndex = String(visual === viewerIndex ? 20 : pos.z);
    card.style.transform = `translate(-50%, -50%) translateX(${pos.x}px) rotateY(${pos.rotate}deg) scale(${pos.scale})`;
  });
}

function openViewer(index) {
  if (index < 0) return;
  viewerIndex = index;
  viewer.hidden = false;
  velX = 0;
  velY = 0;
  renderViewer();
  viewerClose.focus();
}

function closeViewer() {
  viewer.hidden = true;
  wall.focus({ preventScroll: true });
  kickWall();
}

function stepViewer(direction) {
  viewerIndex = wrapIndex(viewerIndex + direction, WALL_ORDER.length);
  renderViewer();
}

viewerClose.addEventListener("click", closeViewer);
viewerPrev.addEventListener("click", () => stepViewer(1 * -1));
viewerNext.addEventListener("click", () => stepViewer(1));

viewerStage.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button")) return;
  viewerStage.setPointerCapture(event.pointerId);
  drag = {
    id: event.pointerId,
    startX: event.clientX,
    lastX: event.clientX,
    lastT: performance.now(),
    vx: 0,
    moved: false,
  };
});

viewerStage.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.id) return;
  const now = performance.now();
  const dx = event.clientX - drag.lastX;
  const dt = Math.max(now - drag.lastT, 1);
  drag.vx = (dx / dt) * 1000;
  drag.lastX = event.clientX;
  drag.lastT = now;
  const offset = event.clientX - drag.startX;
  if (Math.abs(offset) > 8) drag.moved = true;
  layoutViewer(offset);
});

function endDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const offset = event.clientX - drag.startX;
  const projected = offset + project(drag.vx) * 0.18;
  const threshold = Math.min(window.innerWidth * 0.16, 120);
  drag = null;
  if (projected < -threshold) stepViewer(1);
  else if (projected > threshold) stepViewer(-1);
  else layoutViewer(0);
}

viewerStage.addEventListener("pointerup", endDrag);
viewerStage.addEventListener("pointercancel", endDrag);

wall.addEventListener("pointerdown", (event) => {
  if (!wallReady || !viewer.hidden) return;
  wall.setPointerCapture(event.pointerId);
  wall.classList.add("is-dragging");
  velX = 0;
  velY = 0;
  wallDrag = {
    id: event.pointerId,
    lastX: event.clientX,
    lastY: event.clientY,
    startX: event.clientX,
    startY: event.clientY,
    lastT: performance.now(),
    vx: 0,
    vy: 0,
    moved: false,
  };
  tiles.forEach((tile) => {
    tile.dataset.dragged = "0";
  });
  kickWall();
});

wall.addEventListener("pointermove", (event) => {
  if (!wallDrag || event.pointerId !== wallDrag.id) return;
  const now = performance.now();
  const dx = event.clientX - wallDrag.lastX;
  const dy = event.clientY - wallDrag.lastY;
  const dt = Math.max(now - wallDrag.lastT, 1);
  wallDrag.vx = (-dx / dt) * 1000;
  wallDrag.vy = (-dy / dt) * 1000;
  wallDrag.lastX = event.clientX;
  wallDrag.lastY = event.clientY;
  wallDrag.lastT = now;
  if (Math.hypot(event.clientX - wallDrag.startX, event.clientY - wallDrag.startY) > 8) {
    wallDrag.moved = true;
    tiles.forEach((tile) => {
      tile.dataset.dragged = "1";
    });
  }
  camX -= dx;
  camY -= dy;
  layoutWall();
});

function endWallDrag(event) {
  if (!wallDrag || event.pointerId !== wallDrag.id) return;
  velX = wallDrag.vx;
  velY = wallDrag.vy;
  wallDrag = null;
  wall.classList.remove("is-dragging");
  kickWall();
}

wall.addEventListener("pointerup", endWallDrag);
wall.addEventListener("pointercancel", endWallDrag);

wall.addEventListener(
  "wheel",
  (event) => {
    if (!wallReady || !viewer.hidden) return;
    event.preventDefault();
    velX = 0;
    velY = 0;
    camX += event.deltaX;
    camY += event.deltaY;
    layoutWall();
  },
  { passive: false }
);

window.addEventListener("resize", () => {
  if (wheelStarted && !exploding && !wheelStage.hidden && wheelPhase !== "settling") {
    buildWheel();
    if (wheelPhase === "spinning" || wheelPhase === "opening") renderWheel(1, wheelMetrics().tilt, 1, 1);
  }
  if (wallReady || (exploding && wheelPhase !== "settling")) layoutWall();
});

document.addEventListener("keydown", (event) => {
  if (!wallReady && (event.key === "Escape" || event.key === "Enter")) {
    finishIntro();
    return;
  }
  if (!viewer.hidden) {
    if (event.key === "Escape") closeViewer();
    if (event.key === "ArrowRight") stepViewer(1);
    if (event.key === "ArrowLeft") stepViewer(-1);
    return;
  }
  if (!wallReady) return;
  const step = event.shiftKey ? 180 : 80;
  if (event.key === "ArrowRight") {
    camX += step;
    kickWall();
  } else if (event.key === "ArrowLeft") {
    camX -= step;
    kickWall();
  } else if (event.key === "ArrowDown") {
    camY += step;
    kickWall();
  } else if (event.key === "ArrowUp") {
    camY -= step;
    kickWall();
  }
});

startIntro();
