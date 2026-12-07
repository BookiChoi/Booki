import { genres, meanShare, passed, shiftByTransition, threshold, transitions } from '../data/netflix';
import { clamp01, easeInOutCubic, easeOutCubic, lerp, stagger } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 01 of Netflix. Main verb: overlay. Seven rows, one per genre, each with its six moves from
 * one half-year to the next as bars: up for a rise, down for a fall. A template of six dashed
 * boxes, what the rule needs (2 points or more, up then down, every time), is laid over one row
 * after the other. A bar that reaches into its box fits. No row fits six times.
 */

const RANGE = 5; // points, up and down from the baseline of a row: one scale for all rows
const STEPS = transitions.length;
const COUNT = genres.length;

const ROWS = genres.map((genre) => {
  const moves = shiftByTransition[genre];
  // The template starts with a rise or with a fall: the one that leaves the larger margin, as in
  // the data (margin = the smallest of the six moves, each counted in the direction it needs).
  const margin = (first: number) =>
    Math.min(...moves.map((move, i) => move * first * (i % 2 ? -1 : 1)));
  const first = margin(1) >= margin(-1) ? 1 : -1;
  const needs = moves.map((_, i) => first * (i % 2 ? -1 : 1));
  // Arithmetic on the verified moves: a bar fits when it is 2 points or more in its direction.
  const fits = moves.map((move, i) => move * needs[i] >= threshold);
  const result = `FITS ${fits.filter(Boolean).length}/${STEPS}`;
  return {
    label: genre.toUpperCase(),
    mean: `${meanShare[genre].toFixed(2)}%`,
    moves,
    needs,
    fits,
    typed: Array.from({ length: result.length + 1 }, (_, n) => result.slice(0, n)),
  };
});
const KEYS = ['RULE', 'NEEDS', 'GENRES PASSED'];
const VALUES = [
  `≥${threshold} PTS, UP THEN DOWN, EVERY TIME`,
  `${STEPS}/${STEPS}`,
  `${passed.at2_0} / ${passed.of}`,
];
// "H1 23→H2 23" on two lines, under its column.
const COLUMN_LABELS = transitions.map((transition) => {
  const [from, to] = transition.split('→');
  return [`${from}→`, to];
});

// Bars, once per entry (ms): they grow from the baseline, row by row.
const GROW = 500;
const ROW_STEP = 220;
// One round, s: the template visits the rows, then all results hold and go.
const LEAD = 0.6;
const PER_ROW = 1.5;
const SLIDE = 0.6; // the template, onto its row
const LIGHT = 0.3; // the bars that fit
const TYPE = 0.4; // the result
const HOLD = 3;
const CLEAR = 0.8;
const HELD_AT = LEAD + PER_ROW * COUNT;
const ROUND = HELD_AT + HOLD + CLEAR;
const GHOST = 0.2; // a template that has moved on

export default defineFigure({
  ariaLabel:
    'Seven rows, one per genre, each with six bars: how far its share of viewing moved from one half-year to the next, up or down. The rule needs 2 points or more, up then down, every time: six fits out of six. Crime & Thriller fits 2 of 6, Comedy & Romance 1 of 6, Sci-Fi & Fantasy 2 of 6, and Animation, Action & Adventure, Documentary & Reality and Kids & Family 0 of 6. Genres passed: 0 of 7.',
  // The readout and the rows fade in, then the bars grow. After that the template runs in rounds.
  durations: { enter: 500, build: GROW + ROW_STEP * (COUNT - 1), event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space1, space2, space3, space5, widthOf } = tokens;
    const left = Math.ceil(Math.max(...ROWS.map(({ label }) => widthOf(label))) + space5);
    const right = Math.floor(width - widthOf(`FITS ${STEPS}/${STEPS}`) - space5);
    const spacing = (right - left) / STEPS;

    // Top to bottom: readout, the rows, the two lines of the column labels.
    const top = readoutHeight(tokens, KEYS.length) + space5;
    const labelY = height - textSize - space1 - 1;
    const bottom = labelY - cap - space3;
    const rowHeight = (bottom - top) / COUNT;
    const half = rowHeight / 2 - space2; // px, RANGE points
    return {
      ...tokens,
      left,
      right,
      rowHeight,
      unit: half / RANGE, // px per point
      half,
      rowY: ROWS.map((_, row) => Math.round(top + (row + 0.5) * rowHeight)),
      columnX: transitions.map((_, i) => left + (i + 0.5) * spacing),
      barWidth: Math.max(Math.round(spacing / 10), 4),
      boxWidth: Math.round(spacing * 0.5),
      labelY,
      resultX: right + space5,
      keyWidth: readoutKeyWidth(tokens, KEYS),
      dash: [space1, space1],
      fine: [space1 / 2, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, elapsed, idle, still, colors }) {
    const { left, right, rowHeight, unit, half, rowY, columnX, barWidth, boxWidth } = state;
    const { textSize, tracking, cap, space1 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: every row with its template and its result
    const time = still ? HELD_AT : idle % ROUND;
    const clearing = still ? 0 : clamp01((time - HELD_AT - HOLD) / CLEAR);
    const kept = 1 - clearing;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // The moves, under their columns.
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.dim;
    ctx.globalAlpha = shown;
    for (let i = 0; i < STEPS; i++) {
      ctx.fillText(COLUMN_LABELS[i][0], columnX[i] + tracking / 2, state.labelY);
      ctx.fillText(COLUMN_LABELS[i][1], columnX[i] + tracking / 2, state.labelY + space1 + textSize);
    }
    ctx.textAlign = 'left';

    for (let row = 0; row < COUNT; row++) {
      const { label, mean, moves, needs, fits, typed } = ROWS[row];
      const y = rowY[row];
      const since = time - LEAD - row * PER_ROW; // s since the template left for this row
      const laid = still ? 1 : easeInOutCubic(clamp01(since / SLIDE));
      const lit = (still ? 1 : clamp01((since - SLIDE) / LIGHT)) * kept;

      // Name and average share; the baseline, and a guide at 2 points up and down.
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.ink;
      ctx.fillText(label, 0, y - space1);
      ctx.fillStyle = colors.dim;
      ctx.fillText(mean, 0, y + space1 + cap);
      ctx.fillRect(left, y, right - left, 1);
      ctx.strokeStyle = colors.dim;
      ctx.globalAlpha = shown * 0.5;
      ctx.setLineDash(state.fine);
      ctx.beginPath();
      for (const side of [-1, 1]) {
        const guideY = Math.round(y + side * threshold * unit) + 0.5;
        ctx.moveTo(left, guideY);
        ctx.lineTo(right, guideY);
      }
      ctx.stroke();

      // The template: where each bar has to reach. It comes from the row above, and stays behind
      // as a ghost when it has moved on.
      if (since > 0 || still) {
        const isActive = still || since < PER_ROW || row === COUNT - 1;
        const offset = (1 - laid) * -rowHeight;
        ctx.setLineDash(state.dash);
        ctx.strokeStyle = colors.ink;
        ctx.globalAlpha =
          shown * kept * (isActive ? lerp(row ? GHOST : 0, 0.9, laid) : lerp(0.9, GHOST, clamp01((since - PER_ROW) / SLIDE)));
        const boxHeight = Math.round((RANGE - threshold) * unit);
        for (let i = 0; i < STEPS; i++) {
          const boxTop = needs[i] > 0 ? y - half : y + Math.round(threshold * unit);
          ctx.strokeRect(
            Math.round(columnX[i] - boxWidth / 2) + 0.5,
            Math.round(boxTop + offset) + 0.5,
            boxWidth,
            boxHeight,
          );
        }
      }
      ctx.setLineDash(state.solid);

      // The bars: white, in the accent when they fit their box.
      const grown = still ? 1 : easeOutCubic(stagger(elapsed.build, row, GROW, ROW_STEP));
      for (let i = 0; i < STEPS; i++) {
        const length = moves[i] * unit * grown;
        const barX = Math.round(columnX[i] - barWidth / 2);
        ctx.fillStyle = colors.ink;
        ctx.globalAlpha = shown * 0.5;
        ctx.fillRect(barX, y, barWidth, -length);
        if (fits[i] && lit > 0) {
          ctx.fillStyle = colors.accent;
          ctx.globalAlpha = shown * lit;
          ctx.fillRect(barX, y, barWidth, -length);
        }
      }

      // The result, typed on.
      const letters = still ? typed.length - 1 : Math.floor(clamp01((since - SLIDE - LIGHT) / TYPE) * (typed.length - 1));
      if (letters > 0) {
        ctx.globalAlpha = shown * kept;
        ctx.fillStyle = colors.ink;
        ctx.fillText(typed[letters], state.resultX, y + cap / 2);
      }
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
