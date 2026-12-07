import { halves, scifi, threshold } from '../data/netflix';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 04 of Netflix. Main verb: toggle. One line: the share of Sci-Fi & Fantasy in each of the
 * seven half-years. It switches between two states, all titles and without the ten most-watched
 * titles of each half-year. With all titles the second half of 2025 jumps 4.86 points; without
 * each top ten the jump is gone. The other state stays behind as a dashed ghost. Two
 * hits ran in the same half-year: a note that does not change with the line, because they
 * coincide with the jump and were not tested as its cause.
 */

/** "+4.86", "−0.44" */
function signed(value: number) {
  const text = Math.abs(value).toFixed(2);
  return Number(text) === 0 ? text : (value > 0 ? '+' : '−') + text;
}

const COUNT = halves.length;
const SERIES = [scifi.shareAll, scifi.shareWithoutTop10];
const STATES = ['ALL TITLES', 'WITHOUT TOP 10']; // at the lines
const STATE_VALUES = ['ALL TITLES', 'WITHOUT TOP 10 OF EACH HALF-YEAR']; // in the readout
const FROM = 4; // H1 2025
const TO = 5; // H2 2025: the step that is marked
// The step in each state. Arithmetic on the verified shares: 13.11 − 8.25 = +4.86 (the same as
// scifi.jumpH2_2025) and 8.60 − 9.04 = −0.44.
const STEPS = SERIES.map((shares) => signed(shares[TO] - shares[FROM]));
const NOTE = [
  'SAME HALF-YEAR',
  scifi.coincidesWith.map((title) => title.toUpperCase()).join(' · '),
  'CAUSE NOT TESTED',
];
const HALF_LABELS = halves.map((half) => `${half.slice(0, 2)} ${half.slice(-2)}`); // "H1 23"
const KEYS = ['STATE', 'SMALLEST SEASONAL MOVE', 'NEEDED'];
const SMALLEST = [signed(scifi.marginAll).replace('+', ''), signed(scifi.marginWithoutTop10)];
const NEEDED = threshold.toFixed(2);

// One scale for both states, %.
const LOW = 6;
const HIGH = 14;
const NUMBERS = [6, 8, 10, 12, 14];

// One round, s.
const HOLD = 3;
const MORPH = 1;
const ROUND = (HOLD + MORPH) * 2;

const DOT = 3.5; // px, radius
const LINE = 2; // px

export default defineFigure({
  ariaLabel:
    'Share of Sci-Fi & Fantasy in the viewing hours with a known genre, in seven half-years, from the first half of 2023 to the first half of 2026, on a scale from 6% to 14%. With all titles it stays between 8.3% and 9.5%, except in the second half of 2025: 13.1%, a jump of 4.86 points, in the same half-year as Stranger Things and Wednesday; whether they caused it was not tested. Without the ten most-watched titles of each half-year the same step is −0.44 points, from 9.0% to 8.6%. Smallest seasonal move: 0.49 with all titles, −0.54 without each top ten. Needed: 2.00.',
  // The readout and the axes fade in. After that the line switches between its two states.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space1, space2, space3, space5, widthOf } = tokens;
    const top = Math.round(readoutHeight(tokens, KEYS.length) + space5) + 0.5; // HIGH
    const base = Math.round(height - textSize - space2 * 2) + 0.5; // LOW; the half-years below
    const left = Math.ceil(widthOf(`${HIGH}%`) + space3);
    const right = Math.floor(width - Math.max(...STATES.map(widthOf)) - space3 - DOT);
    const y = (share: number) => lerp(base, top, (share - LOW) / (HIGH - LOW));
    const step = (right - left) / (COUNT - 1);
    return {
      ...tokens,
      width,
      left,
      right,
      top,
      base,
      pointX: halves.map((_, i) => left + i * step),
      pointY: SERIES.map((shares) => shares.map(y)),
      guideY: NUMBERS.map((share) => Math.round(y(share)) + 0.5),
      numbers: NUMBERS.map((share) => `${share}%`),
      now: new Float32Array(COUNT), // y of the line in this frame
      keyWidth: readoutKeyWidth(tokens, KEYS),
      values: ['', '', NEEDED],
      dash: [space1, space1],
      solid: [] as number[],
      labelY: base + space2 + cap,
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { left, right, base, pointX, pointY, guideY, now, dash, solid } = state;
    const { textSize, tracking, cap, space1, space2, space5 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: all titles, with the ghost of the other state
    const time = still ? 0 : idle % ROUND;
    // 0 all titles, 1 without the top ten.
    const mix =
      time < HOLD + MORPH
        ? easeInOutCubic(clamp01((time - HOLD) / MORPH))
        : 1 - easeInOutCubic(clamp01((time - HOLD * 2 - MORPH) / MORPH));
    const active = mix < 0.5 ? 0 : 1;
    for (let i = 0; i < COUNT; i++) now[i] = lerp(pointY[0][i], pointY[1][i], mix);

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;

    // Guides and numbers of the share axis, the half-years below.
    for (let i = 0; i < guideY.length; i++) {
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.grid;
      ctx.fillRect(left, guideY[i] - 0.5, right - left, 1);
      ctx.fillStyle = colors.dim;
      ctx.fillText(state.numbers[i], 0, guideY[i] + cap / 2);
    }
    ctx.textAlign = 'center';
    for (let i = 0; i < COUNT; i++) {
      ctx.fillStyle = colors.dim;
      ctx.globalAlpha = shown * 0.6;
      ctx.fillRect(Math.round(pointX[i]), base, 1, space1);
      ctx.globalAlpha = shown;
      ctx.fillText(HALF_LABELS[i], pointX[i] + tracking / 2, state.labelY + space1);
    }
    ctx.textAlign = 'left';

    // Both states as dashed ghosts, with their names at the right end.
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.setLineDash(dash);
    ctx.strokeStyle = colors.dim;
    for (let s = 0; s < SERIES.length; s++) {
      ctx.globalAlpha = shown * 0.8;
      ctx.beginPath();
      for (let i = 0; i < COUNT; i++) ctx.lineTo(pointX[i], pointY[s][i]);
      ctx.stroke();
      ctx.globalAlpha = shown;
      ctx.fillStyle = s === active ? colors.ink : colors.dim;
      ctx.fillText(STATES[s], right + DOT + space2, pointY[s][COUNT - 1] + cap / 2);
    }
    ctx.setLineDash(solid);

    // The marked step: a level line from the first half of 2025, and from it up or down to the
    // second half. Its size beside it.
    const stepX = Math.round(pointX[TO]) + 0.5;
    ctx.strokeStyle = colors.ink;
    ctx.globalAlpha = shown * 0.7;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(pointX[FROM], now[FROM]);
    ctx.lineTo(stepX, now[FROM]);
    ctx.stroke();
    ctx.setLineDash(solid);
    ctx.beginPath();
    ctx.moveTo(stepX - space1, now[FROM]);
    ctx.lineTo(stepX + space1, now[FROM]);
    ctx.moveTo(stepX, now[FROM]);
    ctx.lineTo(stepX, now[TO]);
    ctx.stroke();
    ctx.fillStyle = colors.ink;
    const stepY = (now[FROM] + now[TO]) / 2 + cap / 2;
    for (let s = 0; s < STEPS.length; s++) {
      ctx.globalAlpha = shown * clamp01(s ? mix * 2 - 1 : 1 - mix * 2);
      ctx.fillText(STEPS[s], stepX + space2, stepY);
    }

    // The line: accent with all titles, grey without the top ten.
    ctx.lineWidth = LINE;
    for (let s = 0; s < SERIES.length; s++) {
      const alpha = s ? mix : 1 - mix;
      if (alpha <= 0) continue;
      ctx.strokeStyle = ctx.fillStyle = s ? colors.ink : colors.accent;
      ctx.globalAlpha = shown * alpha * (s ? 0.75 : 1);
      ctx.beginPath();
      for (let i = 0; i < COUNT; i++) ctx.lineTo(pointX[i], now[i]);
      ctx.stroke();
      for (let i = 0; i < COUNT; i++) {
        ctx.beginPath();
        ctx.arc(pointX[i], now[i], DOT, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Beside that half-year: the two hits of the same time. The same in both states, with no line
    // to the jump.
    ctx.textAlign = 'right';
    ctx.globalAlpha = shown;
    const noteX = pointX[TO] - space5 * 2 + tracking; // tracking follows the last letter
    for (let line = 0; line < NOTE.length; line++) {
      ctx.fillStyle = line === 1 ? colors.ink : colors.dim;
      ctx.fillText(NOTE[line], noteX, pointY[0][TO] + cap / 2 + line * (textSize + space1));
    }
    ctx.textAlign = 'left';

    state.values[0] = STATE_VALUES[active];
    state.values[1] = SMALLEST[active];
    drawReadout(ctx, state, colors, shown, KEYS, state.values, state.keyWidth);
  },
});
