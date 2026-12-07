import { clamp01, easeInOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';

/*
 * Scattered points find their place on a line, one at a time. The line starts dashed and closes
 * piece by piece. The last point closes it, and it is the one that matters.
 */

// Waiting place (share of the width and height) and slot on the line, in the order they move.
const POINTS = [
  { x: 0.2, y: 0.5, slot: 1 },
  { x: 0.47, y: 0.36, slot: 2 },
  { x: 0.86, y: 0.44, slot: 6 },
  { x: 0.62, y: 0.31, slot: 4 },
  { x: 0.36, y: 0.55, slot: 0 },
  { x: 0.75, y: 0.54, slot: 7 },
  { x: 0.56, y: 0.49, slot: 3 },
  { x: 0.3, y: 0.34, slot: 5 }, // the key point
];
const KEY = POINTS.length - 1;
const COUNTS = Array.from({ length: POINTS.length + 1 }, (_, n) => `0${n} / 0${POINTS.length}`);
const FAN = [-2, -1, 1, 2]; // slots next to the key point

// px
const RADIUS = 2;
const KEY_RADIUS = 3;
const SMALL_RADIUS = 1;

// Build, ms from the start of each move: the path draws on, the point glides, the line closes, hold.
const MOVE = 760;
const GLIDE_AT = 180;
const LAND_AT = 560;
const CLOSE = 120;

// Event, ms: the path of the key point draws on, bends, and the point follows it.
const KEY_BEND_AT = 350;
const KEY_GLIDE_AT = 950;
const KEY_LAND_AT = 1700;

// Settle, ms: one thing after the other.
const ORBIT = 450;
const FAN_AT = 500;
const FAN_TIME = 450;
const LEADER_AT = 1050;
const LABEL_AT = 1450;

const IDLE_PASS = 14; // s, for the small dot to slide along the line once

/** Eased progress of a move that starts at `start` and takes `duration` ms. */
const move = (elapsed: number, start: number, duration: number) =>
  easeInOutCubic(clamp01((elapsed - start) / duration));

function readTokens() {
  const root = getComputedStyle(document.documentElement);
  const token = (name: string) => root.getPropertyValue(name).trim();
  const px = (name: string) => parseFloat(token(name)) * parseFloat(root.fontSize); // rem tokens
  const textSize = px('--text-label');
  return {
    font: `${token('--weight-regular')} ${textSize}px ${token('--font-label')}`,
    tracking: `${parseFloat(token('--tracking-figure')) * textSize}px`,
    textSize,
    space1: px('--space-1'),
    space2: px('--space-2'),
    space3: px('--space-3'),
    space5: px('--space-5'),
  };
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export default defineFigure({
  ariaLabel:
    'Demo: eight points sit evenly on a closed line. The sixth is highlighted and labelled "key point". The readout says 8 of 8 placed, line closed.',
  durations: { enter: 900, build: MOVE * KEY, event: 2000, settle: 1900 },

  setup({ width, height }) {
    const tokens = readTokens();
    // An odd whole interval puts the slots on half pixels and the joints between them on whole ones:
    // ticks stay sharp and the closed line has no seams.
    const interval = Math.floor((width * 0.8) / POINTS.length) | 1;
    const left = Math.round((width - interval * POINTS.length) / 2);
    const lineY = Math.round(height * 0.68) + 0.5;
    return {
      ...tokens,
      height,
      interval,
      left,
      right: left + interval * POINTS.length,
      lineY,
      leaderY: Math.round(height * 0.4) + 0.5,
      dash: [tokens.space1, tokens.space1],
      solid: [] as number[],
      points: POINTS.map(({ x, y, slot }) => ({
        fromX: x * width,
        fromY: y * height,
        toX: left + interval * (slot + 0.5),
      })),
    };
  },

  draw(ctx, state, { elapsed, idle, colors }) {
    const { points, left, right, interval, lineY, height, dash, solid } = state;
    const { space1, space2, space3, space5, textSize } = state;
    const { enter, build, event, settle } = elapsed;
    const keyX = points[KEY].toX;
    ctx.lineWidth = 1;
    ctx.font = state.font;
    ctx.letterSpacing = state.tracking;

    // Enter: guides, then the open line with its ticks, then the waiting points.
    const shown = move(enter, 0, 300);
    const lineEnd = lerp(left, right, move(enter, 100, 600));
    const waiting = move(enter, 500, 400);

    ctx.globalAlpha = shown;
    ctx.strokeStyle = colors.grid;
    ctx.setLineDash(dash);
    for (let i = 0; i <= 2; i++) {
      const x = Math.round(lerp(left, right, i / 2)) + 0.5;
      line(ctx, x, 0, x, height);
    }

    for (let i = 0; i < points.length; i++) {
      const isKey = i === KEY;
      const { fromX, fromY, toX } = points[i];
      const time = isKey ? event : build - i * MOVE;
      const glideAt = isKey ? KEY_GLIDE_AT : GLIDE_AT;
      const landAt = isKey ? KEY_LAND_AT : LAND_AT;
      const reach = move(time, 0, isKey ? KEY_BEND_AT : GLIDE_AT);
      const bend = isKey ? move(time, KEY_BEND_AT, KEY_GLIDE_AT - KEY_BEND_AT) : 0;
      const glide = move(time, glideAt, landAt - glideAt);
      const closed = move(time, landAt, CLOSE);

      // This point's piece of the line: solid from the middle, dashed where it is still open.
      const start = toX - interval / 2;
      const end = toX + interval / 2;
      const half = (interval / 2) * closed;
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.dim;
      if (closed < 1) {
        ctx.setLineDash(dash);
        ctx.lineDashOffset = start - left;
        if (lineEnd > start) line(ctx, start, lineY, Math.min(lineEnd, toX - half), lineY);
        ctx.lineDashOffset = toX + half - left;
        if (lineEnd > toX + half) line(ctx, toX + half, lineY, Math.min(lineEnd, end), lineY);
        ctx.lineDashOffset = 0;
      }
      ctx.setLineDash(solid);
      if (closed) line(ctx, toX - half, lineY, toX + half, lineY);
      if (lineEnd >= toX) line(ctx, toX, lineY + space1, toX, lineY + space2);

      // The path grows from the slot to the point, and the point uses it up on its way down.
      // It is a quadratic curve: straight with the control point in the middle, bent above the slot.
      const controlX = lerp((fromX + toX) / 2, toX, bend);
      const controlY = lerp((fromY + lineY) / 2, fromY, bend);
      if (reach && glide < 1) {
        const from = Math.max(glide, 1 - reach);
        const cx = lerp(controlX, toX, from);
        const cy = lerp(controlY, lineY, from);
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(toX, lineY);
        ctx.quadraticCurveTo(
          cx,
          cy,
          lerp(lerp(fromX, controlX, from), cx, from),
          lerp(lerp(fromY, controlY, from), cy, from),
        );
        ctx.stroke();
        ctx.setLineDash(solid);
      }

      // The point: a muted ring while it waits, filled once it is its turn.
      const x = lerp(lerp(fromX, controlX, glide), lerp(controlX, toX, glide), glide);
      const y = lerp(lerp(fromY, controlY, glide), lerp(controlY, lineY, glide), glide);
      const radius = isKey ? lerp(RADIUS, KEY_RADIUS, closed) : RADIUS;
      ctx.globalAlpha = waiting * (1 - reach);
      circle(ctx, x, y, radius - 0.5);
      ctx.stroke();
      ctx.globalAlpha = isKey ? reach * (1 - closed) : reach;
      ctx.fillStyle = colors.ink;
      circle(ctx, x, y, radius);
      ctx.fill();
      if (isKey && closed) {
        ctx.globalAlpha = closed;
        ctx.fillStyle = colors.accent;
        ctx.fill();
      }
    }

    // Flourish 1: a small dot circles the key point once.
    ctx.fillStyle = colors.ink;
    if (settle > 0 && settle < ORBIT) {
      const angle = Math.PI * 2 * move(settle, 0, ORBIT) - Math.PI / 2;
      ctx.globalAlpha = Math.sin((Math.PI * settle) / ORBIT);
      circle(ctx, keyX + Math.cos(angle) * space3, lineY + Math.sin(angle) * space3, SMALL_RADIUS);
      ctx.fill();
    }

    // Flourish 2: thin curves fan out from the key point to its neighbours and fold into the line.
    if (settle > FAN_AT && settle < FAN_AT + FAN_TIME) {
      const fan = Math.sin((Math.PI * (settle - FAN_AT)) / FAN_TIME);
      ctx.globalAlpha = fan;
      ctx.strokeStyle = colors.dim;
      for (let i = 0; i < FAN.length; i++) {
        const span = FAN[i] * interval;
        ctx.beginPath();
        ctx.moveTo(keyX, lineY);
        ctx.quadraticCurveTo(keyX + span / 2, lineY - Math.abs(span) * fan, keyX + span, lineY);
        ctx.stroke();
      }
    }

    // Leader line from the key point to its label: up, then to the right.
    const leaderStart = lineY - space3;
    const rise = leaderStart - state.leaderY;
    const drawn = move(settle, LEADER_AT, LABEL_AT - LEADER_AT) * (rise + space5);
    if (drawn) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.dim;
      ctx.beginPath();
      ctx.moveTo(keyX, leaderStart);
      ctx.lineTo(keyX, leaderStart - Math.min(drawn, rise));
      if (drawn > rise) ctx.lineTo(keyX + drawn - rise, state.leaderY);
      ctx.stroke();
    }
    const capMiddle = textSize * 0.36; // from the baseline of the text to the middle of its capitals
    ctx.globalAlpha = move(settle, LABEL_AT, 300);
    ctx.fillStyle = colors.ink;
    ctx.fillText('KEY POINT', keyX + space5 + space2, state.leaderY + capMiddle);

    // Readout and line label: dim key, bright value.
    const isClosed = event >= KEY_LAND_AT + CLOSE;
    const landed = Math.max(Math.floor((build - LAND_AT) / MOVE) + 1, 0);
    const firstRow = space5 + textSize;
    const secondRow = firstRow + textSize + space2;
    const textX = left + space2; // clear of the guide
    const valueX = textX + textSize * 6;
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.fillText('PLACED', textX, firstRow);
    ctx.fillText('LINE', textX, secondRow);
    ctx.fillText('BASELINE', textX, lineY + space5 + textSize);
    ctx.fillStyle = colors.ink;
    ctx.fillText(COUNTS[landed + Number(isClosed)], valueX, firstRow);
    ctx.fillText(isClosed ? 'CLOSED' : 'OPEN', valueX, secondRow);

    // Idle: one small dot slides along the line, slowly.
    if (idle) {
      const pass = (idle % IDLE_PASS) / IDLE_PASS;
      ctx.globalAlpha = Math.min(1, pass * 10, (1 - pass) * 10);
      circle(ctx, lerp(left, right, pass), lineY, SMALL_RADIUS);
      ctx.fill();
    }
  },
});
