import { genres, meanShare, passed, shiftByTransition, threshold, transitions } from '../data/netflix';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 01 of Netflix. Main verb: overlay. Seven rows, one per genre, each with its six moves from
 * one half-year to the next as bars: up for a rise, down for a fall. A template of six dashed
 * boxes, what the rule needs (2 points or more, up then down or the reverse, every time), goes down the rows.
 * A bar that reaches into its box fits and takes the accent, and the row gets its result. No row
 * fits six times. That is one round, and every round is the same: after a short hold the
 * template goes back to the first row, the bars turn grey again and the results go.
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
    result,
  };
});
const KEYS = ['RULE', 'NEEDS', 'GENRES PASSED'];
const VALUES = [
  `≥${threshold} PTS, UP THEN DOWN OR REVERSE, EVERY TIME`,
  `${STEPS}/${STEPS}`,
  `${passed.at2_0} / ${passed.of}`,
];
// "H1 23→H2 23" on two lines, under its column.
const COLUMN_LABELS = transitions.map((transition) => {
  const [from, to] = transition.split('→');
  return [`${from}→`, to];
});

// One round, s: the template goes down the rows, hold, back to the start. Under 6 s.
const PER_ROW = 0.5;
const SLIDE = 0.3; // onto the next row
const LIGHT = 0.2; // the bars that fit, and the result
const HOLD = 1.5;
const BACK = 0.6; // to the start: template on the first row, grey bars, no results
const BACK_AT = PER_ROW * (COUNT - 1) + LIGHT + HOLD;
const ROUND = BACK_AT + BACK;
const GHOST = 0.2; // with reduced motion: the templates of the other rows

export default defineFigure({
  ariaLabel:
    'Seven rows, one per genre, each with six bars: how far its share of the viewing hours with a known genre moved from one half-year to the next, up or down. The rule needs 2 points or more, up then down or the reverse, every time: six fits out of six. Each genre is held against the direction that suits it better. Crime & Thriller fits 2 of 6, Comedy & Romance 1 of 6, Sci-Fi & Fantasy 2 of 6, and Animation, Action & Adventure, Documentary & Reality and Kids & Family 0 of 6. Genres passed: 0 of 7.',
  // The figure fades in at the start of its round. Every round is the same.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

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

  draw(ctx, state, { progress, idle, still, colors }) {
    const { left, right, unit, half, rowY, columnX, barWidth, boxWidth } = state;
    const { textSize, tracking, cap, space1 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: every row with its template and its result
    // The row the template is on, the row it came from, and how far it is.
    const time = idle % ROUND;
    const back = easeInOutCubic(clamp01((time - BACK_AT) / BACK));
    const goingBack = time > BACK_AT;
    const leg = Math.min(Math.floor(time / PER_ROW), COUNT - 2); // from row `leg` to the next
    const fromRow = goingBack ? COUNT - 1 : leg;
    const toRow = goingBack ? 0 : leg + 1;
    const slid = goingBack ? back : easeInOutCubic(clamp01((time - (leg + 1) * PER_ROW + SLIDE) / SLIDE));
    const onRow = slid < 0.5 ? fromRow : toRow;
    const boxHeight = Math.round((RANGE - threshold) * unit);
    const boxTop = (row: number, i: number) =>
      ROWS[row].needs[i] > 0 ? rowY[row] - half : rowY[row] + Math.round(threshold * unit);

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
      const { label, mean, moves, fits, result } = ROWS[row];
      const y = rowY[row];
      // How far the row is checked: once the template is on it, until the way back.
      const lit = still ? 1 : clamp01((time - row * PER_ROW) / LIGHT) * (1 - back);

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

      // The template: where each bar has to reach. One, on its way from row to row; each box
      // goes to where the next row needs it. `still`: on every row.
      if (still || row === onRow) {
        ctx.setLineDash(state.dash);
        ctx.strokeStyle = colors.ink;
        ctx.globalAlpha = shown * (still && row ? GHOST * 2 : 0.9);
        for (let i = 0; i < STEPS; i++) {
          ctx.strokeRect(
            Math.round(columnX[i] - boxWidth / 2) + 0.5,
            Math.round(still ? boxTop(row, i) : lerp(boxTop(fromRow, i), boxTop(toRow, i), slid)) + 0.5,
            boxWidth,
            boxHeight,
          );
        }
      }
      ctx.setLineDash(state.solid);

      // The bars: white, in the accent when they fit their box.
      for (let i = 0; i < STEPS; i++) {
        const length = moves[i] * unit;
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

      // The result. Bright on the row the template is on.
      if (lit > 0) {
        ctx.globalAlpha = shown * lit;
        ctx.fillStyle = row === onRow && !still ? colors.ink : colors.dim;
        ctx.fillText(result, state.resultX, y + cap / 2);
      }
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
