const stage = document.querySelector('.board-stage');
const board = stage.querySelector('.board-surface');
const cards = [...board.querySelectorAll('.pin-card')];
const threads = [...board.querySelectorAll('.board-thread i')];
const phases = [...document.querySelectorAll('.phase')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compactScreen = matchMedia('(max-width: 780px)');

const clamp = (value) => Math.min(1, Math.max(0, value));
const mix = (from, to, fraction) => from + (to - from) * fraction;
const wideShot = { x: 0, y: 0, scale: 1 };

// Scatter the evidence on each visit. Dates and the thread still follow the milestone sequence.
const slots = [
  [0.19, 0.25, -9], [0.61, 0.25, 7], [0.29, 0.68, 6], [0.55, 0.76, -5], [0.81, 0.54, -8],
];
for (let index = slots.length - 1; index > 0; index--) {
  const swap = Math.floor(Math.random() * (index + 1));
  [slots[index], slots[swap]] = [slots[swap], slots[index]];
}
cards.forEach((card, index) => {
  const [x, y, tilt] = slots[index];
  card.style.setProperty('--x', x * 100 + '%');
  card.style.setProperty('--y', y * 100 + '%');
  card.style.setProperty('--tilt', tilt + 'deg');
});

let shots = [];
let stops = [];
let currentScroll = null;
let lastFrameTime = 0;
let frame = 0;

function measure() {
  const width = board.clientWidth;
  const height = board.clientHeight;
  const stageWidth = stage.clientWidth;
  const stageHeight = stage.clientHeight;
  const mobile = compactScreen.matches;
  const scale = mobile ? 2.2 : 2.15;
  const subjectX = mobile ? 0.5 : 0.37;
  const subjectY = mobile ? 0.35 : 0.47;
  // The portrait board starts higher in the shot to leave room for the captions.
  const boardY = mobile ? 0.41 : 0.5;

  const pins = slots.map(([x, y, tilt], index) => {
    const pinOffset = cards[index].offsetHeight * 0.45;
    const radians = tilt * Math.PI / 180;
    return [x * width + Math.sin(radians) * pinOffset, y * height - Math.cos(radians) * pinOffset];
  });
  threads.forEach((thread, index) => {
    const [x, y] = pins[index];
    const [nextX, nextY] = pins[index + 1];
    thread.style.left = x + 'px';
    thread.style.top = y + 'px';
    thread.style.width = Math.hypot(nextX - x, nextY - y) + 'px';
    thread.style.rotate = Math.atan2(nextY - y, nextX - x) + 'rad';
  });

  shots = [
    wideShot,
    ...slots.map(([x, y]) => ({
      x: stageWidth * (subjectX - 0.5) + (0.5 - x) * width * scale,
      y: stageHeight * (subjectY - boardY) + (0.5 - y) * height * scale,
      scale,
    })),
    wideShot,
  ];
  const centers = phases.map((phase) => {
    const bounds = phase.getBoundingClientRect();
    return scrollY + bounds.top + bounds.height / 2 - stageHeight / 2;
  });
  stops = [centers[0] - stageHeight * 0.65, ...centers];
  schedule();
}

function cameraAt(position) {
  const next = stops.findIndex((stop) => position < stop);
  if (next <= 0) return wideShot;

  const progress = (position - stops[next - 1]) / (stops[next] - stops[next - 1]);
  const travel = clamp((progress - 0.11) / 0.78);
  const eased = travel * travel * (3 - 2 * travel);
  const from = shots[next - 1];
  const to = shots[next];
  // Back off between close-ups so the connecting thread stays in view.
  const pullback = Math.sin(Math.PI * travel) * (from.scale > 1 && to.scale > 1 ? 0.28 : 0);
  return {
    x: mix(from.x, to.x, eased) * (1 - pullback / 4),
    y: mix(from.y, to.y, eased),
    scale: mix(from.scale, to.scale, eased) - pullback,
  };
}

function paint(now) {
  frame = 0;
  const target = scrollY;
  const elapsed = Math.min(now - lastFrameTime, 32);
  currentScroll = currentScroll === null || reducedMotion.matches
    ? target
    : mix(currentScroll, target, 1 - Math.exp(-elapsed / 52));
  if (Math.abs(target - currentScroll) < 0.45) currentScroll = target;
  lastFrameTime = now;

  const shot = reducedMotion.matches ? wideShot : cameraAt(currentScroll);
  board.style.setProperty('--pan-x', shot.x + 'px');
  board.style.setProperty('--pan-y', shot.y + 'px');
  board.style.setProperty('--camera', shot.scale);
  stage.style.setProperty('--vignette', 0.22 + 0.24 * clamp(shot.scale - 1));
  if (currentScroll !== target) schedule();
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(paint);
}

const observer = new ResizeObserver(measure);
observer.observe(board);
observer.observe(document.querySelector('main'));
window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', measure);
window.addEventListener('pageshow', measure);
reducedMotion.addEventListener('change', measure);
measure();
