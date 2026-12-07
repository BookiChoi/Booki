import { limits, listings } from '../data/airbnb';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 06 of Airbnb. Main verb: narrow. A field of dots, one for every ten listings. First the
 * listings without a revenue estimate fade, then those that show $0 dim. A frame narrows from the
 * whole field to the dots that are left, which gather inside it: the part the revenue figures
 * describe. It stays narrowed: the dots in the frame stir, the ghosts glimmer.
 */

const PER_DOT = 10;
// Arithmetic on the verified numbers: 30,259 listings -> 3,026 dots; 28.9% of them have no
// estimate (875); 54.7% of the rest show $0 (1,177); 974 are left.
const DOTS = Math.round(listings / PER_DOT);
const NO_ESTIMATE = Math.round((DOTS * limits.noEstimatePct) / 100);
const ZERO = Math.round(((DOTS - NO_ESTIMATE) * limits.zeroOfRestPct) / 100);
const ACTIVE = DOTS - NO_ESTIMATE - ZERO;
const RANGE = `${limits.describedPct[0]}–${limits.describedPct[1]}%`;
const KEYS = ['LISTINGS', 'DESCRIBED'];
const VALUES = [listings.toLocaleString('en-US'), RANGE];
const FRAME = `MOST ACTIVE ${RANGE}`;
const LEGEND = `1 DOT = ${PER_DOT} LISTINGS`;
const STEPS = ['NO ESTIMATE', '$0'];

// Once, s: narrowed within 2 s.
const LEAD = 0.2; // all dots lit
const CHANGE = 0.4; // a group fades or dims
const NARROW = 0.9; // the frame, and the dots that gather in it
const ZERO_AT = LEAD + CHANGE;
const NARROW_AT = ZERO_AT + CHANGE;
const STIR = 0.7; // px, a dot in the frame
const GROUPS = 4; // of ghosts, each with its own glimmer
const GHOST = 0.12;
const DIM = 0.34;

export default defineFigure({
  ariaLabel:
    'A field of 3,026 dots, one for every ten of the 30,259 listings. 28.9% of the listings have no revenue estimate. Of the rest, 54.7% show $0. A frame closes around the dots that are left: the most active 30–45% of listings, the part the revenue figures describe.',
  // The readout and the field fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height, random }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space1, space2, space3, space5, widthOf } = tokens;
    // Top to bottom: readout, the name of the frame, the field, the legend.
    const frameY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const top = Math.round(frameY + space2 + space1);
    const bottom = Math.round(height - textSize - space3);
    const fieldHeight = Math.max(bottom - top, 1);
    // Columns and rows for about square cells.
    const columns = Math.max(Math.ceil(Math.sqrt((DOTS * width) / fieldHeight)), 1);
    const rows = Math.ceil(DOTS / columns);
    const pitchX = width / columns;
    const pitchY = fieldHeight / rows;
    const size = Math.max(Math.round(Math.min(pitchX, pitchY) * 0.5), 1.5);

    // Which dots have no estimate, which show $0: mixed over the field, the same on every load.
    const order = Array.from({ length: DOTS }, (_, i) => i);
    for (let i = DOTS - 1; i > 0; i--) {
      const other = Math.floor(random() * (i + 1));
      [order[i], order[other]] = [order[other], order[i]];
    }
    const x = new Float32Array(DOTS);
    const y = new Float32Array(DOTS);
    for (let i = 0; i < DOTS; i++) {
      x[i] = Math.round((i % columns) * pitchX + (pitchX - size) / 2);
      y[i] = Math.round(top + Math.floor(i / columns) * pitchY + (pitchY - size) / 2);
    }
    const ghosts = Uint16Array.from(order.slice(0, NO_ESTIMATE));
    const zeros = Uint16Array.from(order.slice(NO_ESTIMATE, NO_ESTIMATE + ZERO));
    // The active dots, in reading order, gather in a block in the top left corner of the field,
    // on places of the same grid.
    const active = Uint16Array.from(order.slice(NO_ESTIMATE + ZERO).sort((a, b) => a - b));
    const blockColumns = Math.ceil(Math.sqrt((ACTIVE * width) / fieldHeight));
    const blockRows = Math.ceil(ACTIVE / blockColumns);
    const toX = new Float32Array(ACTIVE);
    const toY = new Float32Array(ACTIVE);
    for (let i = 0; i < ACTIVE; i++) {
      const place = (i % blockColumns) + Math.floor(i / blockColumns) * columns;
      toX[i] = x[place];
      toY[i] = y[place];
    }
    return {
      ...tokens,
      width,
      frameY,
      top,
      bottom,
      size,
      x,
      y,
      ghosts,
      zeros,
      active,
      toX,
      toY,
      blockWidth: Math.round(blockColumns * pitchX),
      blockHeight: Math.round(blockRows * pitchY),
      legendY: height - 1,
      legendWidth: widthOf(LEGEND),
      stepX: [0, widthOf(STEPS[0]) + size + space2 + space5],
      keyWidth: readoutKeyWidth(tokens, KEYS),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, top, bottom, size, x, y, ghosts, zeros, active, toX, toY } = state;
    const { tracking, cap, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: narrowed, with all labels
    const time = idle;
    const back = 0;
    const kept = 1 - back;
    const faded = (still ? 1 : clamp01((time - LEAD) / CHANGE)) * kept;
    const dimmed = (still ? 1 : clamp01((time - ZERO_AT) / CHANGE)) * kept;
    const narrowed = (still ? 1 : easeInOutCubic(clamp01((time - NARROW_AT) / NARROW))) * kept;

    // The field: listings without an estimate, listings that show $0, and the rest.
    ctx.fillStyle = colors.ink;
    for (let group = 0; group < GROUPS; group++) {
      const glimmer = still ? 1 : 1 + 0.45 * Math.sin(idle * 1.7 + group * 1.6) * faded;
      ctx.globalAlpha = shown * lerp(1, GHOST * glimmer, faded);
      for (let i = group; i < ghosts.length; i += GROUPS) ctx.fillRect(x[ghosts[i]], y[ghosts[i]], size, size);
    }
    ctx.globalAlpha = shown * lerp(1, DIM, dimmed);
    for (let i = 0; i < zeros.length; i++) ctx.fillRect(x[zeros[i]], y[zeros[i]], size, size);
    ctx.globalAlpha = shown;
    if (narrowed > 0) {
      // Room for the dots that gather: what was there goes dark.
      if (narrowed >= 1) ctx.clearRect(0, top - 1, state.blockWidth, state.blockHeight);
      for (let i = 0; i < active.length; i++) {
        const stir = still ? 0 : STIR * narrowed;
        ctx.fillRect(
          lerp(x[active[i]], toX[i], narrowed) + Math.sin(idle * 2.1 + i) * stir,
          lerp(y[active[i]], toY[i], narrowed) + Math.cos(idle * 1.7 + i * 2.3) * stir,
          size,
          size,
        );
      }
    } else {
      for (let i = 0; i < active.length; i++) ctx.fillRect(x[active[i]], y[active[i]], size, size);
    }

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;

    // The frame: from the whole field to the block of the dots that are left.
    if (narrowed > 0) {
      ctx.strokeStyle = ctx.fillStyle = colors.accent;
      ctx.lineWidth = 1;
      ctx.globalAlpha = shown * clamp01(narrowed * 6);
      ctx.strokeRect(
        0.5,
        top - 2.5,
        Math.round(lerp(width, state.blockWidth, narrowed)) - 1,
        Math.round(lerp(bottom - top, state.blockHeight, narrowed)) + 3,
      );
      ctx.globalAlpha = shown * clamp01(narrowed * 2 - 1);
      ctx.fillText(FRAME, 0, state.frameY);
    }

    // Legend: what a dot is, and the two groups once they have changed.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.fillText(LEGEND, width - state.legendWidth, state.legendY);
    for (let i = 0; i < STEPS.length; i++) {
      const on = i ? dimmed : faded;
      if (on <= 0) continue;
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * on * (i ? DIM : GHOST) * 1.6;
      ctx.fillRect(state.stepX[i], state.legendY - cap, cap, cap);
      ctx.globalAlpha = shown * on;
      ctx.fillStyle = colors.dim;
      ctx.fillText(STEPS[i], state.stepX[i] + cap + space2, state.legendY);
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
