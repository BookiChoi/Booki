import { limits, listings } from '../data/airbnb';
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 06 of Airbnb. Main verb: narrow. A field of dots, one for every ten listings. First the
 * listings without a revenue estimate fade, then those that show $0 dim. A frame narrows from the
 * whole field to the dots that are left, which gather inside it: the part the revenue figures
 * describe. It stays narrowed. A beam keeps crossing the field: under it the listings without
 * revenue all but vanish and only the dots in the frame are left, bright. A small slice.
 */

const PER_DOT = 10;
// Arithmetic on the verified numbers: 30,259 listings -> 3,026 dots; 28.9% of them have no
// estimate (875); 54.7% of the rest show $0 (1,177); 974 are left, 32.2% as in the data.
const DOTS = Math.round(listings / PER_DOT);
const NO_ESTIMATE = Math.round((DOTS * limits.noEstimatePct) / 100);
const ZERO = Math.round(((DOTS - NO_ESTIMATE) * limits.zeroOfRestPct) / 100);
const ACTIVE = DOTS - NO_ESTIMATE - ZERO;
const DESCRIBED = `${Math.round(limits.describedPct)}%`;
const KEYS = ['LISTINGS', 'DESCRIBED'];
const VALUES = [listings.toLocaleString('en-US'), DESCRIBED];
const FRAME = `WITH REVENUE ${DESCRIBED}`;
const LEGEND = `1 DOT = ${PER_DOT} LISTINGS`;
const STEPS = ['NO ESTIMATE', '$0'];

const SWEEP = 4; // s, the beam across the field
const BAND = 0.09; // of the width: how far from the beam a dot still feels it
const UNSEEN = 0.02; // a listing without revenue, under the beam
const IN_FRAME = 0.7; // a dot in the frame, away from the beam
const GHOST = 0.12;
const DIM = 0.34;

export default defineFigure({
  ariaLabel:
    'A field of 3,026 dots, one for every ten of the 30,259 listings. 28.9% of the listings have no revenue estimate. Of the rest, 54.7% show $0. A frame closes around the dots that are left: about 32% of listings, the ones with any estimated revenue. The revenue figures come from these.',
  // The figure fades in, narrowed. The beam runs without an end.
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
    // The active dots stand in a block in the top left corner of the field, on places of the
    // same grid.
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
      // The three kinds of dots, in the order they are drawn: where they are, how bright they
      // are away from the beam and under it, and how many px they grow under it.
      sets: [
        { x: Float32Array.from(ghosts, (i) => x[i]), y: Float32Array.from(ghosts, (i) => y[i]), level: GHOST, lit: UNSEEN, grow: 0 },
        { x: Float32Array.from(zeros, (i) => x[i]), y: Float32Array.from(zeros, (i) => y[i]), level: DIM, lit: UNSEEN, grow: 0 },
        { x: toX, y: toY, level: IN_FRAME, lit: 1, grow: 1 },
      ],
      blockWidth: Math.round(blockColumns * pitchX),
      blockHeight: Math.round(blockRows * pitchY),
      legendY: height - 1,
      legendWidth: widthOf(LEGEND),
      stepX: [0, widthOf(STEPS[0]) + size + space2 + space5],
      keyWidth: readoutKeyWidth(tokens, KEYS),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, top, bottom, size, sets } = state;
    const { tracking, cap, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: narrowed, with all labels, no beam
    const faded = 1;
    const dimmed = 1;
    const narrowed = 1;
    // The beam: left to right, again and again. It starts and ends outside the field.
    const band = width * BAND;
    const beamX = still ? -band * 2 : ((idle % SWEEP) / SWEEP) * (width + band * 2) - band;

    // The field. Away from the beam: listings without an estimate as ghosts, listings that show
    // $0 dim, the rest in the frame. Under the beam the first two all but vanish and the rest is
    // at its brightest: what the revenue figures see.
    ctx.fillStyle = colors.ink;
    for (let set = 0; set < sets.length; set++) {
      const { x, y, level, lit, grow } = sets[set];
      // Room for the dots in the frame: what was there goes dark.
      if (set === sets.length - 1) ctx.clearRect(0, top - 1, state.blockWidth, state.blockHeight);
      const away = still && set === sets.length - 1 ? 1 : level;
      ctx.globalAlpha = shown * away;
      for (let i = 0; i < x.length; i++) {
        if (Math.abs(x[i] - beamX) >= band) ctx.fillRect(x[i], y[i], size, size);
      }
      for (let i = 0; i < x.length; i++) {
        const near = 1 - Math.abs(x[i] - beamX) / band;
        if (near <= 0) continue;
        const under = near * near * (3 - 2 * near);
        ctx.globalAlpha = shown * lerp(away, lit, under);
        ctx.fillRect(x[i] - (grow * under) / 2, y[i] - (grow * under) / 2, size + grow * under, size + grow * under);
      }
    }
    if (!still) {
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = shown * 0.9 * clamp01((beamX + band) / band) * clamp01((width + band - beamX) / band);
      ctx.fillRect(Math.round(beamX), top - 2, 1, bottom - top + 2);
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
