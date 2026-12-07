import { rows } from '../data/online-retail';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 07 of Online Retail. Main verb: fade. All rows left after cleaning as a field of dots, one for
 * every 200 rows. A quarter of them, the rows without a customer ID, fade to ghosts: the customer
 * numbers do not see them. Then the exact duplicates that were kept flicker once and stay lit.
 */

const PER_DOT = 200;
// Arithmetic on the verified numbers: 528,997 rows ÷ 200 -> 2,645 dots; 25.0% of them without a
// customer ID -> 661; 5,268 duplicates ÷ 200 = 26.3 -> 26.
const DOTS = Math.round(rows.clean / PER_DOT);
const NO_ID = Math.round((DOTS * rows.noCustomerIdPct) / 100);
const DUPLICATES = Math.round(rows.duplicatesKept / PER_DOT);
const KEYS = ['ROWS AFTER CLEANING', 'NO ID', 'STATISTICAL TESTS'];
const VALUES = [rows.clean.toLocaleString('en-US'), `${rows.noCustomerIdPct.toFixed(1)}%`, '0'];
const STEPS = [
  `NO CUSTOMER ID  ${rows.noCustomerId.toLocaleString('en-US')}`,
  `${rows.duplicatesKept.toLocaleString('en-US')} DUPLICATES KEPT`,
];
const LEGEND = `1 DOT = ${PER_DOT} ROWS`;

// One round, s.
const LEAD = 1.2; // all dots lit
const FADE = 0.9;
const WAIT = 0.8;
const FLICKER = 0.6; // on, off, on
const HOLD = 2;
const BACK = 1;
const FLICKER_AT = LEAD + FADE + WAIT;
const BACK_AT = FLICKER_AT + FLICKER + HOLD;
const ROUND = BACK_AT + BACK + 0.4;
const GHOST = 0.12;
const LIT = 0.8;

export default defineFigure({
  ariaLabel:
    'A field of 2,645 dots, one for every 200 of the 528,997 rows left after cleaning. A quarter of the rows, 132,017 or 25.0%, have no customer ID and fade out. 5,268 exact duplicate rows were kept and stay in. No statistical tests were run.',
  // The readout and the field fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height, random }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space2, space3, space5, widthOf } = tokens;
    // Top to bottom: readout, the field, the legend (on two lines where one is too short).
    const top = Math.round(readoutHeight(tokens, KEYS.length) + space5);
    const stepWidth = STEPS.map((step) => cap + space2 + widthOf(step));
    const isNarrow = stepWidth[0] + stepWidth[1] + widthOf(LEGEND) + space5 * 2 > width;
    const legendY = height - 1;
    const bottom = Math.round(height - textSize * (isNarrow ? 2 : 1) - (isNarrow ? space2 : 0) - space3);
    const fieldHeight = Math.max(bottom - top, 1);
    // Columns and rows for about square cells.
    const columns = Math.max(Math.ceil(Math.sqrt((DOTS * width) / fieldHeight)), 1);
    const pitchX = width / columns;
    const pitchY = fieldHeight / Math.ceil(DOTS / columns);
    const size = Math.max(Math.round(Math.min(pitchX, pitchY) * 0.5), 1.5);

    // Which dots have no customer ID and which are duplicates is for the eye only: the data has
    // the counts, not the place of a row in this field. The same on every load.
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
    return {
      ...tokens,
      width,
      size,
      x,
      y,
      ghosts: Uint16Array.from(order.slice(0, NO_ID)),
      duplicates: Uint16Array.from(order.slice(NO_ID, NO_ID + DUPLICATES)),
      others: Uint16Array.from(order.slice(NO_ID + DUPLICATES)),
      legendY,
      legendX: width - widthOf(LEGEND),
      stepX: [0, isNarrow ? 0 : stepWidth[0] + space5],
      stepY: [isNarrow ? legendY - textSize - space2 : legendY, legendY],
      keyWidth: readoutKeyWidth(tokens, KEYS),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { size, x, y, ghosts, duplicates, others } = state;
    const { tracking, cap, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: faded, with both labels
    const time = still ? BACK_AT : idle % ROUND;
    const kept = still ? 1 : 1 - easeInOutCubic(clamp01((time - BACK_AT) / BACK));
    const faded = (still ? 1 : easeInOutCubic(clamp01((time - LEAD) / FADE))) * kept;
    // On, off, on: one flicker, then the duplicates stay in the accent.
    const flicker = clamp01((time - FLICKER_AT) / FLICKER);
    const marked = (still ? 1 : flicker <= 0 ? 0 : flicker < 0.3 ? 1 : flicker < 0.55 ? 0.15 : 1) * kept;

    // The field: rows without a customer ID, the duplicates, and all the others.
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = shown * lerp(LIT, GHOST, faded);
    for (let i = 0; i < ghosts.length; i++) ctx.fillRect(x[ghosts[i]], y[ghosts[i]], size, size);
    ctx.globalAlpha = shown * LIT;
    for (let i = 0; i < others.length; i++) ctx.fillRect(x[others[i]], y[others[i]], size, size);
    ctx.globalAlpha = shown * LIT * (1 - marked);
    for (let i = 0; i < duplicates.length; i++) ctx.fillRect(x[duplicates[i]], y[duplicates[i]], size, size);
    if (marked > 0) {
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = shown * marked;
      for (let i = 0; i < duplicates.length; i++) {
        ctx.fillRect(x[duplicates[i]] - 1, y[duplicates[i]] - 1, size + 2, size + 2);
      }
    }

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;

    // Legend: what a dot is, and the two groups once they have changed.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.fillText(LEGEND, state.legendX, state.legendY);
    for (let i = 0; i < STEPS.length; i++) {
      const on = i ? (still ? 1 : clamp01(flicker * 3) * kept) : faded;
      if (on <= 0) continue;
      ctx.globalAlpha = shown * on * (i ? 1 : GHOST * 2.5);
      ctx.fillStyle = i ? colors.accent : colors.ink;
      ctx.fillRect(state.stepX[i], state.stepY[i] - cap, cap, cap);
      ctx.globalAlpha = shown * on;
      ctx.fillStyle = colors.ink;
      ctx.fillText(STEPS[i], state.stepX[i] + cap + space2, state.stepY[i]);
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
