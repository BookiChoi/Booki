import { genres, meanShare, passed, shiftByTransition, threshold, transitions } from '../data/netflix';
import { clamp01, easeOutCubic } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawGridLine } from '../lib/canvas/grid';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 01 of Netflix. Main verb: pluck. Seven wires, one per genre, between a DOWN and an UP pole.
 * For each of the six moves from one half-year to the next, every wire is plucked to how far the
 * share of its genre moved, and springs back. A pluck of 2 points or more shows in the accent and
 * counts in the tally of its wire. No wire clears 2 points every time.
 */

const RANGE = 5; // points, on each side of the centre: one scale for all wires
const STEPS = transitions.length;
const BAR = `${threshold} PTS`;

/** "+4.86", "−2.79" */
function signed(value: number, digits = 2) {
  const text = Math.abs(value).toFixed(digits);
  return Number(text) === 0 ? text : (value > 0 ? '+' : '−') + text;
}

const ROWS = genres.map((genre) => {
  const moves = shiftByTransition[genre];
  // Arithmetic on the verified moves: how many of them, up to each step, are 2 points or more in
  // either direction. To pass, a genre needs all six, in turns up and down.
  let count = 0;
  const cleared = moves.map((move) => (count += Math.abs(move) >= threshold ? 1 : 0));
  return {
    label: genre.toUpperCase(),
    mean: `${meanShare[genre].toFixed(2)}%`,
    moves,
    values: moves.map((move) => signed(move)),
    cleared,
  };
});
const TALLY = Array.from({ length: STEPS + 1 }, (_, n) => `${BAR} CLEARED ${n}/${STEPS}`);
const KEYS = ['MOVE', 'GENRES PASSED'];
const PASSED = `${passed.at2_0} / ${passed.of}`;
const AXIS = [-4, -2, 0, 2, 4];
const AXIS_LABELS = AXIS.map((point) => signed(point, 0));

// One step, s: the wires are pulled, held, let go, and ring out.
const PULL = 0.3;
const HELD = 0.4;
const SPRING = 0.8;
const REST = 0.1;
const LONG_STEP = 4; // H1 25→H2 25, the largest move: held longer
const LONG_HELD = 2.4;
const END = 1.4; // all wires straight, the tallies complete
const heldOf = (step: number) => (step === LONG_STEP ? LONG_HELD : HELD);
const STARTS: number[] = [];
let ROUND = 0;
for (let step = 0; step < STEPS; step++) {
  STARTS.push(ROUND);
  ROUND += PULL + heldOf(step) + SPRING + REST;
}
ROUND += END;
// Let go, the wire swings through its centre a few times and comes to rest.
const DAMPING = 5; // per s
const SWING = Math.PI * 2 * 3.5; // rad per s

const DOT = 3.5; // px, radius
const WIRE = 1.5; // px

export default defineFigure({
  ariaLabel:
    'Seven wires, one per genre, each plucked six times by how far its share of viewing moved from one half-year to the next. A pluck of 2 points or more counts. Crime & Thriller clears 2 points in 3 of 6 moves, Sci-Fi & Fantasy in 2 of 6, with the largest move of all, +4.86 points in the second half of 2025, Comedy & Romance in 1 of 6, the other four genres in none. Genres passed: 0 of 7.',
  // The readout, the wires and the axis fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { cap, space1, space2, space3, space5, widthOf } = tokens;
    const left = Math.ceil(Math.max(...ROWS.map(({ label }) => widthOf(label))) + space5);
    const right = Math.floor(width - widthOf(TALLY[0]) - space5);
    const centre = Math.round((left + right) / 2) + 0.5;
    const unit = (right - left) / (RANGE * 2); // px per point

    // Top to bottom: readout, the names of the poles, the wires, the axis with its numbers.
    const headerY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const numberY = height - 1;
    const axisY = Math.round(numberY - cap - space2 - space1);
    const rowsTop = headerY + space3;
    const rowHeight = (axisY - rowsTop) / ROWS.length;
    return {
      ...tokens,
      width,
      left,
      right,
      centre,
      unit,
      headerY,
      numberY,
      axisY,
      rowsTop,
      rowY: ROWS.map((_, row) => Math.round(rowsTop + (row + 0.5) * rowHeight) + 0.5),
      lift: Math.min(rowHeight * 0.3, space5 * 1.5) / RANGE, // px a wire leaves its line, per point
      barX: [-threshold, threshold].map((point) => Math.round(centre + point * unit)),
      axisX: AXIS.map((point) => Math.round(centre + point * unit)),
      keyWidth: readoutKeyWidth(tokens, KEYS),
      tallyX: right + space5,
      values: ['', PASSED],
      // Half the width of each value, to keep it off the guides.
      half: ROWS.map(({ values }) => values.map((value) => widthOf(value) / 2)),
      guideX: [-threshold, 0, threshold].map((point) => centre + point * unit),
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, left, right, centre, unit, headerY, axisY, rowY, lift, barX } = state;
    const { tracking, cap, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: straight wires, each with its six moves as ticks
    const time = idle % ROUND;
    let step = STEPS - 1;
    while (step > 0 && time < STARTS[step]) step--;
    const local = time - STARTS[step];
    const since = local - PULL - heldOf(step); // s since the wires were let go
    // 0 straight, 1 at the move, and swinging around 0 after it is let go.
    const pull = still
      ? 0
      : since > 0
        ? Math.exp(-DAMPING * since) * Math.cos(SWING * since)
        : easeOutCubic(clamp01(local / PULL));
    const flash = still ? 0 : since > 0 ? Math.exp(-DAMPING * since) : clamp01(local / PULL);
    const counted = still ? STEPS - 1 : local >= PULL ? step : step - 1; // last move in the tallies

    // The bar: a faint guide at 2 points on each side, through all wires. Then the centre.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    for (let i = 0; i < barX.length; i++) drawGridLine(ctx, barX[i], width, axisY, space1);
    ctx.fillStyle = colors.grid;
    ctx.fillRect(centre - 0.5, state.rowsTop, 1, axisY - state.rowsTop);

    // Names of the poles, the bar, and the numbers of the axis.
    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.fillStyle = colors.dim;
    ctx.textAlign = 'left';
    ctx.fillText('DOWN', left, headerY);
    ctx.textAlign = 'right';
    ctx.fillText('UP', right + tracking, headerY);
    ctx.textAlign = 'center';
    ctx.fillText(BAR, barX[1] + tracking / 2, headerY);
    ctx.globalAlpha = shown * 0.4;
    ctx.fillStyle = colors.ink;
    ctx.fillRect(left, axisY, right - left, 1);
    for (let i = 0; i < state.axisX.length; i++) ctx.fillRect(state.axisX[i], axisY, 1, space1);
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    for (let i = 0; i < state.axisX.length; i++) {
      ctx.fillText(AXIS_LABELS[i], state.axisX[i] + tracking / 2, state.numberY);
    }
    ctx.textAlign = 'left';
    ctx.fillText('POINTS', 0, state.numberY);

    ctx.lineJoin = 'round';
    for (let row = 0; row < ROWS.length; row++) {
      const { label, mean, moves, values, cleared } = ROWS[row];
      const y = rowY[row];
      const move = moves[step];
      const clears = Math.abs(move) >= threshold;

      // Name and average share of the genre; the poles of its wire.
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.ink;
      ctx.fillText(label, 0, y - space1);
      ctx.fillStyle = colors.dim;
      ctx.fillText(mean, 0, y + space1 + cap);
      ctx.fillRect(left, y - space2, 1, space2 * 2);
      ctx.fillRect(right - 1, y - space2, 1, space2 * 2);

      if (still) {
        ctx.fillStyle = colors.ink;
        ctx.globalAlpha = 0.5;
        ctx.fillRect(left, y - 0.5, right - left, 1);
        for (let i = 0; i < STEPS; i++) {
          const isOver = Math.abs(moves[i]) >= threshold;
          ctx.fillStyle = isOver ? colors.accent : colors.ink;
          ctx.globalAlpha = isOver ? 1 : 0.7;
          ctx.fillRect(Math.round(centre + moves[i] * unit) - 1, y - space2, 2, space2 * 2);
        }
      } else {
        // The wire, pulled to a point: up and to the right for a rise, down and left for a fall.
        const reach = move * pull;
        const knotX = centre + reach * unit;
        const knotY = y - reach * lift;
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(knotX, knotY);
        ctx.lineTo(right, y);
        ctx.lineWidth = WIRE;
        ctx.strokeStyle = ctx.fillStyle = colors.ink;
        ctx.globalAlpha = shown * 0.6;
        ctx.stroke();
        ctx.globalAlpha = shown;
        ctx.beginPath();
        ctx.arc(knotX, knotY, DOT, 0, Math.PI * 2);
        ctx.fill();
        if (clears && flash > 0.01) {
          ctx.strokeStyle = ctx.fillStyle = colors.accent;
          ctx.globalAlpha = shown * flash;
          ctx.beginPath();
          ctx.moveTo(left, y);
          ctx.lineTo(knotX, knotY);
          ctx.lineTo(right, y);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(knotX, knotY, DOT + 1, 0, Math.PI * 2);
          ctx.fill();
        }
        // The move, in points, at the knot while it is held.
        if (since <= 0 || flash > 0.05) {
          ctx.globalAlpha = shown * flash * (clears ? 1 : 0.6);
          ctx.fillStyle = colors.ink;
          const above = move > 0;
          const heldX = centre + move * unit;
          const heldY = y - move * lift;
          // Centred on the knot, or beside a guide that it would stand on.
          const half = state.half[row][step];
          let textX = heldX - half;
          for (let i = 0; i < state.guideX.length; i++) {
            const guide = state.guideX[i];
            if (Math.abs(heldX - guide) > half + space1) continue;
            textX = heldX < guide ? guide - space1 - half * 2 : guide + space1 + 1;
          }
          ctx.fillText(values[step], textX, above ? heldY - DOT - space2 : heldY + DOT + space2 + cap);
        }
      }

      // Its tally.
      const count = counted >= 0 ? cleared[counted] : 0;
      ctx.globalAlpha = shown;
      ctx.fillStyle = count ? colors.ink : colors.dim;
      ctx.fillText(TALLY[count], state.tallyX, y + cap / 2);
    }

    state.values[0] = still ? `ALL ${STEPS}` : transitions[step];
    drawReadout(ctx, state, colors, shown, KEYS, state.values, state.keyWidth);
  },
});
