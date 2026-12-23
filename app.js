const PHOTOS = [
  { id: "01", w: 1400, h: 934 },
  { id: "02", w: 1400, h: 934 },
  { id: "03", w: 1400, h: 1106 },
  { id: "04", w: 1400, h: 934 },
  { id: "05", w: 1400, h: 934 },
  { id: "06", w: 1033, h: 1600 },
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
  { id: "20", w: 1400, h: 2100 },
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
  { id: "33", w: 1400, h: 1866 },
  { id: "34", w: 1400, h: 1866 },
  { id: "35", w: 1400, h: 934 },
];

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const intro = document.getElementById("intro");
const introVideo = document.getElementById("intro-video");
const introSkip = document.getElementById("intro-skip");
const introSound = document.getElementById("intro-sound");
const galleryGrid = document.getElementById("gallery-grid");
const viewer = document.getElementById("viewer");
const viewerFlow = document.getElementById("viewer-flow");
const viewerCount = document.getElementById("viewer-count");
const viewerClose = document.getElementById("viewer-close");
const viewerPrev = document.getElementById("viewer-prev");
const viewerNext = document.getElementById("viewer-next");
const viewerStage = document.getElementById("viewer-stage");

let introDone = false;
let viewerIndex = 0;
let drag = null;

function thumbSrc(id) {
  return `photos/${id}.jpg`;
}

function fullSrc(id) {
  return `photos/full/${id}.jpg`;
}

function renderGallery() {
  const frag = document.createDocumentFragment();
  PHOTOS.forEach((photo, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "shot";
    button.style.setProperty("--i", String(Math.min(index, 18)));
    button.setAttribute("aria-label", `Open photograph ${index + 1} of ${PHOTOS.length}`);
    const img = document.createElement("img");
    img.src = thumbSrc(photo.id);
    img.alt = "";
    img.width = photo.w;
    img.height = photo.h;
    img.loading = index < 6 ? "eager" : "lazy";
    img.decoding = "async";
    button.appendChild(img);
    button.addEventListener("click", () => openViewer(index));
    frag.appendChild(button);
  });
  galleryGrid.appendChild(frag);
}

function finishIntro() {
  if (introDone) return;
  introDone = true;
  introVideo.pause();
  intro.classList.add("is-leaving");
  document.body.classList.remove("is-intro");
  document.body.classList.add("is-ready");
  window.setTimeout(() => {
    intro.hidden = true;
  }, reduceMotion ? 200 : 720);
}

function startIntro() {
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
    window.setTimeout(finishIntro, 280);
  });

  introVideo.addEventListener("error", finishIntro);

  window.setTimeout(() => {
    if (!introDone && introVideo.paused && introVideo.currentTime === 0) {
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
  PHOTOS.forEach((photo, index) => {
    if (Math.abs(index - viewerIndex) > 2) return;
    const card = document.createElement("figure");
    card.className = "viewer-card";
    card.dataset.index = String(index);
    const img = document.createElement("img");
    img.src = fullSrc(photo.id);
    img.alt = "";
    img.draggable = false;
    card.appendChild(img);
    viewerFlow.appendChild(card);
  });
  layoutViewer(0);
  viewerCount.textContent = `${String(viewerIndex + 1).padStart(2, "0")}  /  ${String(PHOTOS.length).padStart(2, "0")}`;
}

function layoutViewer(dragX) {
  const cards = viewerFlow.querySelectorAll(".viewer-card");
  cards.forEach((card) => {
    const index = Number(card.dataset.index);
    const pos = cardOffset(index, viewerIndex, dragX);
    card.style.opacity = String(pos.opacity);
    card.style.zIndex = String(index === viewerIndex ? 20 : pos.z);
    card.style.transform = `translate(-50%, -50%) translateX(${pos.x}px) rotateY(${pos.rotate}deg) scale(${pos.scale})`;
  });
}

function openViewer(index) {
  viewerIndex = index;
  viewer.hidden = false;
  document.body.style.overflow = "hidden";
  renderViewer();
  viewerClose.focus();
}

function closeViewer() {
  viewer.hidden = true;
  document.body.style.overflow = "";
  const shot = galleryGrid.querySelectorAll(".shot")[viewerIndex];
  if (shot) shot.focus();
}

function stepViewer(direction) {
  const next = viewerIndex + direction;
  if (next < 0 || next >= PHOTOS.length) {
    layoutViewer(0);
    return;
  }
  viewerIndex = next;
  renderViewer();
}

viewerClose.addEventListener("click", closeViewer);
viewerPrev.addEventListener("click", () => stepViewer(-1));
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
  const projected = offset + drag.vx * 0.18;
  const threshold = Math.min(window.innerWidth * 0.16, 120);
  drag = null;
  if (projected < -threshold) stepViewer(1);
  else if (projected > threshold) stepViewer(-1);
  else layoutViewer(0);
}

viewerStage.addEventListener("pointerup", endDrag);
viewerStage.addEventListener("pointercancel", endDrag);

document.addEventListener("keydown", (event) => {
  if (!introDone && (event.key === "Escape" || event.key === "Enter")) {
    finishIntro();
    return;
  }
  if (viewer.hidden) return;
  if (event.key === "Escape") closeViewer();
  if (event.key === "ArrowRight") stepViewer(1);
  if (event.key === "ArrowLeft") stepViewer(-1);
});

renderGallery();
startIntro();
