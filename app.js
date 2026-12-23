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
let spinSpeed = 18;
let wheelFrame = 0;
let exploding = false;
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
  document.body.classList.remove("is-intro", "is-wheel");
  document.body.classList.add("is-wall", "is-ready");
  layoutWall();
  wall.focus({ preventScroll: true });
}

function buildWheel() {
  const phone = window.innerWidth < 700;
  const cardW = phone ? Math.min(86, window.innerWidth * 0.22) : Math.min(128, window.innerWidth * 0.09);
  const cardH = cardW * 1.3;
  const radius = phone ? Math.min(window.innerWidth * 0.46, 176) : Math.min(window.innerWidth * 0.3, 430);
  const wheelIds = WALL_ORDER.filter((_, index) => index % 2 === 0);
  wheel.replaceChildren();
  wheel.style.transition = "";
  wheel.style.opacity = "1";
  wheel.style.setProperty("--card-w", `${cardW}px`);
  wheel.style.setProperty("--card-h", `${cardH}px`);
  wheelIds.forEach((id, index) => {
    const card = document.createElement("div");
    card.className = "wheel-card";
    card.style.setProperty("--card-w", `${cardW}px`);
    card.style.setProperty("--card-h", `${cardH}px`);
    const angle = (index / wheelIds.length) * 360;
    card.dataset.angle = String(angle);
    card.dataset.radius = String(radius);
    card.style.transform = `rotateY(${angle}deg) translateZ(${radius}px) rotateY(180deg)`;
    const img = document.createElement("img");
    img.src = thumbSrc(id);
    img.alt = "";
    img.draggable = false;
    card.appendChild(img);
    wheel.appendChild(card);
  });
}

function renderWheel() {
  wheel.style.transform = `rotateX(-18deg) rotateY(${spinAngle}deg)`;
}

function spinWheel(now, started) {
  if (!wheelStarted || exploding) return;
  const t = started || now;
  const elapsed = now - t;
  spinSpeed = 16 + Math.min(elapsed / 2800, 1) * 38;
  spinAngle -= spinSpeed * (1 / 60);
  renderWheel();
  if (elapsed < 2800) {
    wheelFrame = requestAnimationFrame((next) => spinWheel(next, t));
  } else {
    explodeWheel();
  }
}

function explodeWheel() {
  if (exploding) return;
  exploding = true;
  layoutWall();
  wall.style.opacity = "0";

  const cards = [...wheel.querySelectorAll(".wheel-card")];
  cards.forEach((card, index) => {
    const angle = Number(card.dataset.angle);
    const radius = Number(card.dataset.radius);
    const delay = (index % 6) * 22;
    card.style.transition = `transform 920ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`;
    card.style.transform = `rotateY(${angle}deg) translateZ(${radius * 1.62}px) rotateY(180deg)`;
  });

  window.setTimeout(() => {
    wheelStage.classList.add("is-settling");
    wall.style.transition = "opacity 720ms cubic-bezier(0.22, 1, 0.36, 1)";
    wall.style.opacity = "1";
    cards.forEach((card, index) => {
      const angle = Number(card.dataset.angle);
      const radius = Number(card.dataset.radius);
      const delay = (index % 6) * 16;
      card.style.transition = `transform 780ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, opacity 420ms ease ${delay + 280}ms`;
      card.style.transform = `rotateY(${angle}deg) translateZ(${radius * 2.35}px) rotateY(180deg)`;
      card.style.opacity = "0";
    });
  }, 860);

  window.setTimeout(() => {
    wheelStage.classList.add("is-leaving");
    window.setTimeout(() => {
      wheelStage.hidden = true;
      wheelStage.classList.remove("is-leaving", "is-in", "is-settling");
      wall.style.transition = "";
      revealWall();
    }, 420);
  }, 1680);
}

function startWheel() {
  if (wheelStarted) return;
  wheelStarted = true;
  introVideo.pause();
  intro.classList.add("is-leaving");
  intro.hidden = true;

  if (reduceMotion) {
    revealWall();
    return;
  }

  document.body.classList.remove("is-intro");
  document.body.classList.add("is-wheel");
  buildWheel();
  wheelStage.hidden = false;
  wheelStage.classList.add("is-in");
  spinAngle = 0;
  renderWheel();
  wheelFrame = requestAnimationFrame((now) => spinWheel(now));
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
  if (wheelStarted && !exploding && !wheelStage.hidden) buildWheel();
  if (wallReady || exploding) layoutWall();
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
