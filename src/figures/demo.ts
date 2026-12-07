import { easeInOutCubic, easeOutCubic, lerp, stagger } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';

// Scattered dots gather on a line, and one of them stands out.
const APPEAR = 280; // ms per dot
const STEP = 40; // ms between two dots
const RADIUS = 3;
const HIGHLIGHT_RADIUS = 4;
const DRIFT = 1; // px

export default defineFigure({
  ariaLabel: 'Demo: scattered dots gather on a line and one of them is highlighted.',
  durations: { enter: 300, build: 1200, event: 700, settle: 300 },

  setup({ width, height, compact, random }) {
    const count = compact ? 12 : 24;
    const left = width * 0.1;
    const right = width * 0.9;
    const lineY = Math.round(height * 0.65) + 0.5; // a 1px line is sharp on half pixels
    const dots = Array.from({ length: count }, (_, i) => ({
      fromX: lerp(left, right, random()),
      fromY: lerp(height * 0.15, height * 0.85, random()),
      toX: Math.round(lerp(left, right, (i + 0.5) / count)) + 0.5,
      turn: random() * Math.PI * 2,
    }));
    return { left, right, lineY, dots, highlight: Math.floor(count * 0.7), markTop: height * 0.3 };
  },

  draw(ctx, { left, right, lineY, dots, highlight, markTop }, { progress, elapsed, idle, colors }) {
    const gather = easeInOutCubic(progress.event);
    const drift = DRIFT * Math.min(idle, 1);
    ctx.lineWidth = 1;

    ctx.strokeStyle = colors.dim;
    ctx.beginPath();
    ctx.moveTo(left, lineY);
    ctx.lineTo(lerp(left, right, easeOutCubic(progress.enter)), lineY);
    ctx.stroke();

    const mark = easeOutCubic(progress.settle);
    if (mark) {
      const x = dots[highlight].toX;
      ctx.strokeStyle = colors.accent;
      ctx.beginPath();
      ctx.moveTo(x, lineY);
      ctx.lineTo(x, lerp(lineY, markTop, mark));
      ctx.stroke();
    }

    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i];
      const still = i === highlight;
      const x = lerp(dot.fromX, dot.toX, gather) + (still ? 0 : Math.cos(idle + dot.turn) * drift);
      const y = lerp(dot.fromY, lineY, gather) + (still ? 0 : Math.sin(idle + dot.turn) * drift);

      ctx.globalAlpha = easeOutCubic(stagger(elapsed.build, i, APPEAR, STEP));
      ctx.fillStyle = colors.ink;
      ctx.beginPath();
      ctx.arc(x, y, still ? lerp(RADIUS, HIGHLIGHT_RADIUS, gather) : RADIUS, 0, Math.PI * 2);
      ctx.fill();
      if (still && gather) {
        ctx.globalAlpha = gather;
        ctx.fillStyle = colors.accent;
        ctx.fill();
      }
    }
  },
});
