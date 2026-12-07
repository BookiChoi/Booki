import { genres, halves, scorecard, shareByHalf } from '../data/netflix';
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawGridLine } from '../lib/canvas/grid';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 06 of Netflix. Main verb: settle. Seven rows, one per genre. A marker runs through the
 * seven shares of its genre, half-year by half-year, and settles at the last one, the first half
 * of 2026: the starting point of the plan, inside a band of 2 points on each side. On the right
 * the second half of 2026 waits: pending. The markers stay; a faint dot keeps going through the
 * seven shares of each row, up to the marker.
 */

const COUNT = genres.length;
const LAST = halves.length - 1;
const NAMES = genres.map((genre) => genre.toUpperCase());
const SHARES = genres.map((genre) => shareByHalf[genre]);
const BAND = scorecard.bandPoints;
const KEYS = ['BASELINE', 'BAND', 'STATUS'];
const VALUES = [`${scorecard.baseline} · ${scorecard.baselineStatus}`, `±${BAND} PTS`, scorecard.status];
const NEXT = 'H2 2026'; // the half-year after the baseline: the one to be scored

// One scale for all rows, %.
const HIGH = 35;
const NUMBERS = [0, 5, 10, 15, 20, 25, 30, 35];
const NUMBER_LABELS = NUMBERS.map((share) => `${share}%`);

// Once, s: the markers settle within 2 s.
const LEAD = 0.3; // the markers come in at the first half of 2023
const STAGGER = 0.05; // from one row to the next
const PER_HALF = 0.2;
const TRAVEL = PER_HALF * LAST;
const HELD_AT = LEAD + STAGGER * (COUNT - 1) + TRAVEL;
// After that, in each row: a faint dot through the same shares, again and again.
const GHOST_HALF = 0.4; // s per half-year
const GHOST_TRAVEL = GHOST_HALF * LAST;
const GHOST_ROUND = GHOST_TRAVEL + 0.6; // it fades at the marker, then starts again
const GHOST_STAGGER = 0.27; // from one row to the next

const MARKER = 4; // px, radius

export default defineFigure({
  ariaLabel:
    'Seven rows, one per genre, on a scale from 0% to 35% of viewing. Each marker settles at the share of its genre in the first half of 2026, inside a band of 2 points on each side: Crime & Thriller 31.72%, Comedy & Romance 20.07%, Animation 13.32%, Sci-Fi & Fantasy 9.51%, Action & Adventure 8.39%, Documentary & Reality 5.97%, Kids & Family 5.38%. This starting point is provisional. The second half of 2026 is an empty slot in every row: pending.',
  // The readout, the rows and the bands fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space1, space2, space3, space5, widthOf } = tokens;
    const left = Math.ceil(Math.max(...NAMES.map(widthOf)) + space5);
    const slotWidth = Math.ceil(widthOf(scorecard.status) + space3 * 2);
    const slotX = Math.floor(width - slotWidth);
    const right = slotX - space5;
    const unit = (right - left) / HIGH; // px per %

    // Top to bottom: readout, the name of the slot, the rows, the axis with its numbers.
    const headerY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const numberY = height - 1;
    const axisY = Math.round(numberY - cap - space2 - space1);
    const rowsTop = headerY + space3;
    const rowHeight = (axisY - rowsTop) / COUNT;
    const bandHeight = Math.round(Math.min(rowHeight * 0.42, space5 * 1.5));
    return {
      ...tokens,
      width,
      left,
      right,
      unit,
      headerY,
      numberY,
      axisY,
      rowY: NAMES.map((_, row) => Math.round(rowsTop + (row + 0.5) * rowHeight)),
      bandHeight,
      slotX,
      slotWidth,
      slotHeight: Math.round(textSize + space2 * 2),
      numberX: NUMBERS.map((share) => Math.round(left + share * unit)),
      keyWidth: readoutKeyWidth(tokens, KEYS),
      shares: NAMES.map(() => ({ hundredths: -1, text: '' })),
      dash: [space1, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, left, right, unit, axisY, rowY, bandHeight, slotX, slotWidth, slotHeight } = state;
    const { tracking, cap, space1 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: all markers settled
    const time = still ? HELD_AT : idle;
    const leaving = 0;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;

    // Guides and numbers of the share axis.
    ctx.textAlign = 'center';
    for (let i = 0; i < NUMBERS.length; i++) {
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.grid;
      drawGridLine(ctx, state.numberX[i], width, axisY, space1);
      ctx.fillStyle = colors.dim;
      ctx.fillText(NUMBER_LABELS[i], state.numberX[i] + tracking / 2, state.numberY);
      ctx.globalAlpha = shown * 0.4;
      ctx.fillStyle = colors.ink;
      ctx.fillRect(state.numberX[i], axisY, 1, space1);
    }
    ctx.fillRect(left, axisY, right - left, 1);
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.fillText(NEXT, slotX + slotWidth / 2 + tracking / 2, state.headerY);
    ctx.textAlign = 'left';

    ctx.lineWidth = 1;
    for (let row = 0; row < COUNT; row++) {
      const y = rowY[row];
      const shares = SHARES[row];

      // Where the marker is: through the half-years in straight steps, then it eases into the
      // last one.
      const since = time - LEAD - row * STAGGER;
      const at = clamp01(since / TRAVEL) * LAST;
      const half = Math.min(Math.floor(at), LAST - 1);
      const part = at - half;
      const share = lerp(shares[half], shares[half + 1], half === LAST - 1 ? easeOutCubic(part) : part);
      const settled = clamp01((since - TRAVEL) / 0.4);
      const visible = clamp01((time - row * STAGGER * 0.5) / (LEAD * 0.6)) * (1 - leaving);

      // The row, and a tick at each half-year the marker has passed.
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * 0.15;
      ctx.fillRect(left, y, right - left, 1);
      ctx.globalAlpha = shown * 0.45 * (1 - leaving);
      for (let i = 0; i <= LAST; i++) {
        if (i > at) break;
        ctx.fillRect(Math.round(left + shares[i] * unit), y - space1, 1, space1 * 2 + 1);
      }

      // The band: 2 points on each side of the first half of 2026.
      const bandX = Math.round(left + (shares[LAST] - BAND) * unit) + 0.5;
      ctx.strokeStyle = colors.accent;
      ctx.globalAlpha = shown * lerp(0.55, 1, settled * (1 - leaving));
      ctx.strokeRect(bandX, y - bandHeight / 2 + 0.5, Math.round(BAND * 2 * unit), bandHeight);

      // The faint dot: straight from half-year to half-year, gone at the marker.
      const ghost = still || time < HELD_AT ? -1 : (time - HELD_AT + row * GHOST_STAGGER) % GHOST_ROUND;
      if (ghost >= 0) {
        const ghostAt = clamp01(ghost / GHOST_TRAVEL) * LAST;
        const ghostHalf = Math.min(Math.floor(ghostAt), LAST - 1);
        const ghostShare = lerp(shares[ghostHalf], shares[ghostHalf + 1], ghostAt - ghostHalf);
        ctx.fillStyle = colors.ink;
        ctx.globalAlpha = shown * 0.45 * clamp01(ghost / 0.3) * (1 - clamp01((ghost - GHOST_TRAVEL) / 0.4));
        ctx.beginPath();
        ctx.arc(left + ghostShare * unit, y + 0.5, MARKER - 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // The marker.
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * visible;
      ctx.beginPath();
      ctx.arc(left + share * unit, y + 0.5, MARKER, 0, Math.PI * 2);
      ctx.fill();

      // Name of the genre, and the share at the marker.
      const cached = state.shares[row];
      const hundredths = Math.round(share * 100);
      if (hundredths !== cached.hundredths) {
        cached.hundredths = hundredths;
        cached.text = `${(hundredths / 100).toFixed(2)}%`;
      }
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.ink;
      ctx.fillText(NAMES[row], 0, y - space1);
      ctx.globalAlpha = shown * visible;
      ctx.fillStyle = colors.dim;
      ctx.fillText(cached.text, 0, y + space1 + cap);

      // The slot of the next half-year: empty, pending. It breathes.
      ctx.globalAlpha = shown * (still ? 1 : 0.7 + 0.3 * Math.sin(idle * 1.6 - row * 0.5));
      ctx.strokeStyle = colors.dim;
      ctx.setLineDash(state.dash);
      ctx.strokeRect(slotX + 0.5, y - Math.floor(slotHeight / 2) + 0.5, slotWidth - 1, slotHeight);
      ctx.setLineDash(state.solid);
      ctx.textAlign = 'center';
      ctx.fillText(scorecard.status, slotX + slotWidth / 2 + tracking / 2, y + cap / 2 + 0.5);
      ctx.textAlign = 'left';
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
