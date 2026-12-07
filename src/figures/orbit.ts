import { genres, halves, shareByHalf } from '../data/netflix';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 02 of Netflix. Main verb: orbit. A ring is one year: the first half on the left, the second
 * half on the right. A head runs around it, and each time it enters a side the figure moves on one
 * half-year: seven ticks on the ring, one per genre, take the length of its share of viewing then.
 * The test asks for the same swing on every turn.
 */

const COUNT = genres.length;
const LABELLED = 3; // the three largest genres have their name and share at the end of their tick
const NAMES = genres.map((genre) => genre.toUpperCase());
const SHARES = genres.map((genre) => shareByHalf[genre]);
const FULL = 35; // %, the longest tick the scale has room for: one scale for all genres
const KEYS = ['HALF-YEAR', 'GENRES', 'RULE'];
const SIDES = ['FIRST HALF', 'SECOND HALF'];

// One round, s. The seven half-years, and one more half turn on the way back to the first.
const SLOT = 3; // the head on one side of the ring
const SLOTS = halves.length + 1;
const ROUND = SLOT * SLOTS;
const EASE = 0.9; // the ticks move to the shares of the next half-year
const TRAIL = 1.1; // rad, behind the head
const TRAIL_STEPS = 10;
const HEAD = 4; // px, radius
const TICK = 4; // px, width

export default defineFigure({
  ariaLabel:
    'A ring stands for one year, the first half on the left and the second half on the right. A head runs around it through seven half-years, from the first half of 2023 to the first half of 2026. Seven ticks on the ring, one per genre, show its share of viewing in the current half-year. In the first half of 2026: Crime & Thriller 31.7%, Comedy & Romance 20.1%, Animation 13.3%, the other four genres between 5.4% and 9.5%. The rule of the test: the same swing every year.',
  // The readout and the ring fade in. After that the head runs without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space2, space4, space5, widthOf } = tokens;
    const top = readoutHeight(tokens, KEYS.length) + space5;
    const room = height - top;
    const labelWidth = Math.max(...NAMES.slice(0, LABELLED).map(widthOf));
    const labelHeight = textSize * 2 + space2 * 2; // name and share, above the tick at the top
    const longest = Math.min(room * 0.3, width * 0.2); // px, a tick of FULL
    // The ring is wide and low, as seen from above its plane.
    const radiusX = Math.max((width - longest * 1.2) / 2 - labelWidth * 0.75, width * 0.2);
    // Below the ring only short ticks: the small genres.
    const below = longest * 0.3;
    const radiusY = Math.max(
      Math.min(radiusX * 0.62, (room - longest - below - labelHeight) / 2),
      space5,
    );
    const centreX = width / 2;
    const used = labelHeight + longest + radiusY * 2 + below;
    const centreY = top + Math.max(room - used, 0) / 2 + labelHeight + longest + radiusY;

    // Ticks: the largest genre at the top, the others clockwise. Each points away from the centre.
    const ticks = NAMES.map((_, i) => {
      const angle = -Math.PI / 2 + (i / COUNT) * Math.PI * 2;
      const x = Math.cos(angle) * radiusX;
      const y = Math.sin(angle) * radiusY;
      const length = Math.hypot(x, y);
      return { x: centreX + x, y: centreY + y, dx: x / length, dy: y / length };
    });
    return {
      ...tokens,
      centreX,
      centreY,
      radiusX,
      radiusY,
      unit: longest / FULL, // px per %
      ticks,
      sideX: [centreX - radiusX + space5, centreX + radiusX - space5],
      keyWidth: readoutKeyWidth(tokens, KEYS),
      values: ['', String(COUNT).padStart(2, '0'), 'SAME SWING EVERY YEAR'],
      shares: ticks.map(() => ({ tenths: -1, text: '' })),
      gap: space2,
      mark: space4 / 2,
      capHalf: cap / 2,
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { centreX, centreY, radiusX, radiusY, unit, ticks, tracking, textSize, cap, gap } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: the first half of 2026, the head on the first-half side
    const time = still ? (halves.length - 0.5) * SLOT : idle % ROUND;
    const slot = Math.floor(time / SLOT);
    const local = time - slot * SLOT;
    const isReturn = slot === halves.length; // on the way back to the first half-year
    // The head is in the middle of a side in the middle of its slot: left for a first half.
    const angle = Math.PI / 2 + (time / SLOT) * Math.PI;
    const side = slot % 2;

    // From which half-year to which, and how far. The first half-year of a round is already
    // there: the way back ends on it.
    const from = isReturn ? halves.length - 1 : Math.max(slot - 1, 0);
    const to = isReturn ? 0 : slot;
    const moved = still ? 1 : easeInOutCubic(clamp01(local / (isReturn ? SLOT : EASE)));
    const through = isReturn ? 1 - 0.75 * Math.sin((Math.PI * local) / SLOT) : 1;

    // The ring, with a mark where the halves of the year meet.
    ctx.lineWidth = 1;
    ctx.strokeStyle = ctx.fillStyle = colors.ink;
    ctx.globalAlpha = shown * 0.5;
    ctx.beginPath();
    ctx.ellipse(centreX, centreY, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(Math.round(centreX), centreY - radiusY, 1, state.mark);
    ctx.fillRect(Math.round(centreX), centreY + radiusY - state.mark, 1, state.mark);

    // The two sides, the one of the current half-year bright.
    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.globalAlpha = shown;
    for (let i = 0; i < SIDES.length; i++) {
      ctx.fillStyle = i === side && !isReturn ? colors.ink : colors.dim;
      ctx.textAlign = i ? 'right' : 'left';
      ctx.fillText(SIDES[i], state.sideX[i] + (i ? tracking : 0), centreY + state.capHalf);
    }

    // Ticks: the share of each genre, away from the ring.
    ctx.lineWidth = TICK;
    ctx.lineCap = 'butt';
    for (let i = 0; i < COUNT; i++) {
      const { x, y, dx, dy } = ticks[i];
      const share = lerp(SHARES[i][from], SHARES[i][to], moved);
      const length = share * unit;
      ctx.strokeStyle = colors.ink;
      ctx.globalAlpha = shown * through * (i < LABELLED ? 1 : 0.7);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx * length, y + dy * length);
      ctx.stroke();
      if (i >= LABELLED) continue;

      const cached = state.shares[i];
      const tenths = Math.round(share * 10);
      if (tenths !== cached.tenths) {
        cached.tenths = tenths;
        cached.text = `${(tenths / 10).toFixed(1)}%`;
      }
      // Name and share at the end of the tick: above it at the top, beside it on the sides.
      const endX = x + dx * (length + gap);
      const endY = y + dy * (length + gap);
      const isTop = Math.abs(dx) < 0.3;
      ctx.textAlign = isTop ? 'center' : dx > 0 ? 'left' : 'right';
      const nameY = isTop ? endY - textSize - gap / 2 : endY - gap / 4;
      const pull = ctx.textAlign === 'left' ? 0 : ctx.textAlign === 'right' ? tracking : tracking / 2;
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.ink;
      ctx.fillText(NAMES[i], endX + pull, nameY);
      ctx.globalAlpha = shown * through;
      ctx.fillStyle = colors.dim;
      ctx.fillText(cached.text, endX + pull, nameY + gap / 2 + cap + gap / 2);
    }
    ctx.textAlign = 'left';

    // The head, in the accent, with a short trail.
    ctx.lineWidth = 2;
    ctx.strokeStyle = ctx.fillStyle = colors.accent;
    if (!still) {
      for (let i = 0; i < TRAIL_STEPS; i++) {
        ctx.globalAlpha = shown * ((i + 1) / TRAIL_STEPS) ** 2 * 0.9;
        ctx.beginPath();
        ctx.ellipse(
          centreX,
          centreY,
          radiusX,
          radiusY,
          0,
          angle - TRAIL * (1 - i / TRAIL_STEPS),
          angle - TRAIL * (1 - (i + 1) / TRAIL_STEPS),
        );
        ctx.stroke();
      }
    }
    ctx.globalAlpha = shown;
    ctx.shadowColor = colors.accent;
    ctx.shadowBlur = HEAD * 2;
    ctx.beginPath();
    ctx.arc(centreX + Math.cos(angle) * radiusX, centreY + Math.sin(angle) * radiusY, HEAD, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    state.values[0] = isReturn ? '' : halves[slot];
    drawReadout(ctx, state, colors, shown, KEYS, state.values, state.keyWidth);
  },
});
