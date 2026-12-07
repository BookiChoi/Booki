import { superhost } from '../data/airbnb';
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 03 of Airbnb. Main verb: mirror. A spine in the middle, four rows: the four biggest groups.
 * In each row the average estimated revenue per listing of other hosts runs to the left and that of
 * superhosts to the right, on the same dollar scale. How many times as much stands at the end of the superhost
 * bar. A difference, not a cause. The rows stay; a highlight goes from row to row.
 */

const ROOM_NAMES: Record<string, string> = { 'Entire home/apt': 'WHOLE HOME', 'Private room': 'PRIVATE ROOM' };
/** $32,027.87 -> "$32.0K", rounded from the verified mean. */
const dollars = (value: number) => `$${(value / 1000).toFixed(1)}K`;
const ROWS = superhost.map(({ borough, room, superhostMean, regularMean, ratio }) => ({
  label: `${borough.toUpperCase()} · ${ROOM_NAMES[room] ?? room.toUpperCase()}`,
  means: [regularMean, superhostMean], // left, right
  values: [dollars(regularMean), dollars(superhostMean)],
  ratio: `${ratio.toFixed(1)}×`,
}));
const RATIOS = superhost.map(({ ratio }) => ratio);
const SIDES = ['OTHER HOSTS', 'SUPERHOSTS'];
const NOTE = 'DIFFERENCE, NOT CAUSE';
const KEYS = ['GAP', 'REVENUE'];
const VALUES = [`${Math.min(...RATIOS).toFixed(1)}× – ${Math.max(...RATIOS).toFixed(1)}×`, 'AVERAGE PER LISTING'];

// One dollar scale for both sides.
const HIGH = 50000;
const TICKS = [0, 25000, 50000];
const TICK_LABELS = ['$0', '$25K', '$50K'];

// Once, s: all rows within 2 s.
const LEAD = 0.1;
const PER_ROW = 0.3; // from one row to the next
const DRAW = 0.6; // a row, from the spine outward
const HELD_AT = LEAD + PER_ROW * (ROWS.length - 1) + DRAW;
// After that: a highlight, one row at a time.
const EACH = 1; // s
const CROSS = 0.3; // of it, from one row to the next
const AWAY = 0.55; // a row without the highlight

export default defineFigure({
  ariaLabel:
    'Four rows, the four biggest groups, mirrored on a spine: average estimated yearly revenue per listing, of other hosts to the left and of superhosts to the right, on one scale from $0 to $50K. Brooklyn private rooms: $5.3K and $32.0K, 6.0 times. Brooklyn whole homes: $11.1K and $40.3K, 3.6 times. Manhattan whole homes: $14.7K and $48.8K, 3.3 times. Manhattan private rooms: $10.5K and $29.0K, 2.8 times. A difference, not a cause.',
  // The readout, the spine and the axis fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space1, space2, space3, space5, widthOf } = tokens;
    // Right of the longest superhost bar: its value and how many times as much.
    const room = Math.max(...ROWS.map(({ values, ratio }) => widthOf(values[1]) + space3 + widthOf(ratio))) + space2 * 2;
    const spine = Math.round(width / 2);
    const unit = (width / 2 - room) / HIGH; // px per dollar

    // Top to bottom: readout, the names of the two sides, the rows, the axis, the note.
    const headerY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const noteY = height - 1;
    const numberY = noteY - textSize - space3;
    const axisY = Math.round(numberY - cap - space2 - space1);
    const rowsTop = headerY + space3;
    const rowHeight = (axisY - rowsTop) / ROWS.length;
    const barHeight = Math.round(Math.min(rowHeight * 0.3, space5 * 2));
    return {
      ...tokens,
      width,
      spine,
      unit,
      headerY,
      noteY,
      numberY,
      axisY,
      rowsTop,
      barHeight,
      // Top of the bar of each row; its name stands above the bar, on the spine.
      barY: ROWS.map((_, row) => Math.round(rowsTop + (row + 0.5) * rowHeight - barHeight / 2 + (cap + space2) / 2)),
      tickX: TICKS.map((value) => Math.round(value * unit)),
      valueWidth: ROWS.map(({ values }) => values.map(widthOf)),
      noteWidth: widthOf(NOTE),
      keyWidth: readoutKeyWidth(tokens, KEYS),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { spine, unit, axisY, barHeight, barY, tickX } = state;
    const { tracking, cap, space1, space2, space3 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: all four rows
    const time = still ? HELD_AT : idle;
    const kept = 1;
    const scanning = !still && time >= HELD_AT;
    const turn = Math.max(time - HELD_AT, 0) / EACH;
    const lit = Math.floor(turn) % ROWS.length;
    const crossed = clamp01((turn - Math.floor(turn)) / CROSS);

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;

    // Axis: the same dollars to the left and to the right of the spine.
    ctx.textAlign = 'center';
    for (const side of [-1, 1]) {
      for (let i = side < 0 ? 1 : 0; i < TICKS.length; i++) {
        const x = spine + side * tickX[i];
        ctx.globalAlpha = shown * 0.4;
        ctx.fillStyle = colors.ink;
        ctx.fillRect(x, axisY, 1, space1);
        ctx.globalAlpha = shown;
        ctx.fillStyle = colors.dim;
        ctx.fillText(TICK_LABELS[i], x + tracking / 2, state.numberY);
      }
    }
    ctx.globalAlpha = shown * 0.4;
    ctx.fillStyle = colors.ink;
    ctx.fillRect(spine - tickX[2], axisY, tickX[2] * 2 + 1, 1);

    // Names of the two sides, and the note.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.textAlign = 'right';
    ctx.fillText(SIDES[0], spine - space3 + tracking, state.headerY);
    ctx.textAlign = 'left';
    ctx.fillText(SIDES[1], spine + space3, state.headerY);
    ctx.fillText(NOTE, spine - state.noteWidth / 2, state.noteY);

    for (let row = 0; row < ROWS.length; row++) {
      const { label, means, values, ratio } = ROWS[row];
      const y = barY[row];
      const drawn = (still ? 1 : easeOutCubic(clamp01((time - LEAD - row * PER_ROW) / DRAW))) * kept;
      const labelled = (still ? 1 : clamp01((time - LEAD - row * PER_ROW - DRAW * 0.6) / 0.3)) * kept;

      // How bright the row is: all the same until the highlight starts.
      const highlight = !scanning
        ? 1
        : row === lit
          ? Math.max(crossed, turn < 1 ? 1 : 0)
          : row === (lit + ROWS.length - 1) % ROWS.length
            ? 1 - crossed
            : turn < 1
              ? 1 - crossed
              : 0;
      const level = lerp(AWAY, 1, highlight);

      // The spine of the row, and its name above it.
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.dim;
      ctx.fillRect(spine, y - space1, 1, barHeight + space1 * 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * lerp(0.7, 1, highlight);
      ctx.fillText(label, spine + tracking / 2, y - space1 - space2);

      // Other hosts to the left, superhosts to the right, in the accent.
      const leftWidth = means[0] * unit * drawn;
      const rightWidth = means[1] * unit * drawn;
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * 0.45 * level;
      ctx.fillRect(spine - leftWidth, y, leftWidth, barHeight);
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = shown * level;
      ctx.fillRect(spine + 1, y, rightWidth, barHeight);

      // The averages at the ends of the bars, and how many times as much.
      const textY = y + barHeight / 2 + cap / 2;
      ctx.globalAlpha = shown * labelled;
      ctx.fillStyle = colors.dim;
      ctx.textAlign = 'right';
      ctx.fillText(values[0], spine - means[0] * unit - space2 + tracking, textY);
      ctx.textAlign = 'left';
      const valueX = spine + 1 + means[1] * unit + space2;
      ctx.fillText(values[1], valueX, textY);
      ctx.fillStyle = highlight > 0.5 ? colors.ink : colors.dim;
      ctx.fillText(ratio, valueX + state.valueWidth[row][1] + space3, textY);
    }
    ctx.textAlign = 'left';

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
