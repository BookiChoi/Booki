import { clamp01 } from './easing';
import { PHASES, type Figure, type FigureColors, type FigureFrame } from './figure';

const START_RATIO = 0.4; // visible part of the canvas that starts the figure
const MAX_PIXEL_RATIO = 2;
const MAX_STEP = 50; // ms per frame; a hidden tab gets no frames, so the figure resumes where it was
const compactWindow = '(width < 1024px)'; // the stack breakpoint

interface Player {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  figure: Figure;
  total: number; // ms, all phases
  time: number; // ms since the start
  ratio: number; // canvas px per CSS px
  width: number; // CSS px, 0 until the first measurement
  height: number;
  state: unknown;
  frame: FigureFrame;
}

// The mouse, for figures that react to it. Client px.
const mouse = { x: 0, y: 0, present: false };

const pixelRatio = () => Math.min(devicePixelRatio, MAX_PIXEL_RATIO);

const players = new Map<Element, Player>();
const playing = new Set<Player>();

function readColors(canvas: HTMLCanvasElement): FigureColors {
  const style = getComputedStyle(canvas);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    ink: token('--dark-fg'),
    dim: token('--dark-dim'),
    grid: token('--dark-grid'),
    accent: token('--project-accent'),
  };
}

/** mulberry32 */
function createRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function draw(player: Player) {
  const { ctx, figure, frame, ratio, width, height } = player;
  if (!width || !height) return;

  let start = 0;
  for (const phase of PHASES) {
    const duration = figure.durations[phase];
    const elapsed = Math.min(Math.max(player.time - start, 0), duration);
    frame.elapsed[phase] = elapsed;
    frame.progress[phase] = duration ? clamp01(elapsed / duration) : Number(player.time >= start);
    start += duration;
  }
  frame.idle = Math.max(player.time - player.total, 0) / 1000;
  frame.still = reducedMotion.matches;
  frame.pointer.active = Boolean(figure.pointer) && mouse.present && !frame.still;
  if (frame.pointer.active) {
    const box = player.canvas.getBoundingClientRect();
    frame.pointer.x = mouse.x - box.left;
    frame.pointer.y = mouse.y - box.top;
  }

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  figure.draw(ctx, player.state, frame);
  ctx.restore();
}

// One loop for all figures on the page. It stops when none is playing.
let request = 0;
let lastTime = 0;

function tick(time: number) {
  const step = Math.min(Math.max(time - lastTime, 0), MAX_STEP);
  lastTime = time;
  for (const player of playing) {
    player.time += step;
    // Browser zoom, or a window dragged to another screen.
    if (player.ratio !== pixelRatio()) {
      resize(player, player.width, player.height);
    } else {
      player.frame.step = step / 1000;
      draw(player);
    }
  }
  request = playing.size ? requestAnimationFrame(tick) : 0;
}

function play(player: Player) {
  if (playing.has(player)) return;
  player.time = 0;
  player.frame.colors = readColors(player.canvas);
  playing.add(player);
  if (request) return;
  lastTime = performance.now();
  request = requestAnimationFrame(tick);
}

/** Back to the start, ready for the next entry. With reduced motion: the settled picture. */
function rest(player: Player) {
  playing.delete(player);
  player.time = reducedMotion.matches ? player.total : 0;
  player.frame.step = 0;
  draw(player);
}

function resize(player: Player, width: number, height: number) {
  const { canvas, figure } = player;
  player.width = width;
  player.height = height;
  player.ratio = pixelRatio();
  canvas.width = Math.round(width * player.ratio);
  canvas.height = Math.round(height * player.ratio);
  player.state = figure.setup({
    width,
    height,
    compact: matchMedia(compactWindow).matches,
    random: createRandom(1),
  });
  player.frame.step = 0;
  draw(player);
}

let reducedMotion: MediaQueryList;
let visibility: IntersectionObserver;
let sizes: ResizeObserver;

function observeVisibility() {
  visibility?.disconnect();
  visibility = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        const player = players.get(target)!;
        if (!intersectionRatio) rest(player);
        else if (intersectionRatio >= START_RATIO && !reducedMotion.matches) play(player);
      }
    },
    { threshold: [0, START_RATIO] },
  );
  for (const canvas of players.keys()) visibility.observe(canvas);
}

function start() {
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addEventListener('change', () => {
    for (const player of players.values()) rest(player);
    observeVisibility(); // reports every figure again, so visible ones start
  });
  sizes = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      resize(players.get(target)!, contentRect.width, contentRect.height);
    }
  });
  observeVisibility();
  addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      mouse.present = true;
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => (mouse.present = false));
}

// Canvas text does not update when its font arrives, so figures wait for it.
// If the font fails to load, they start with the fallback font.
let fonts: Promise<unknown> | undefined;

async function loadFonts() {
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-label');
  await document.fonts.load(`1em ${family}`).catch(() => {});
  await document.fonts.ready;
}

/** Runs a figure on a canvas whose size comes from CSS. */
export async function mountFigure(canvas: HTMLCanvasElement, figure: Figure) {
  await (fonts ??= loadFonts());
  if (!reducedMotion) start();
  const total = PHASES.reduce((sum, phase) => sum + figure.durations[phase], 0);
  players.set(canvas, {
    canvas,
    ctx: canvas.getContext('2d')!,
    figure,
    total,
    time: reducedMotion.matches ? total : 0,
    ratio: 1,
    width: 0,
    height: 0,
    state: undefined,
    frame: {
      progress: { enter: 0, build: 0, event: 0, settle: 0 },
      elapsed: { enter: 0, build: 0, event: 0, settle: 0 },
      idle: 0,
      still: false,
      colors: readColors(canvas),
      step: 0,
      pointer: { x: 0, y: 0, active: false },
    },
  });
  sizes.observe(canvas);
  visibility.observe(canvas);
}
