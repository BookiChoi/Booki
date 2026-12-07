import { AIRPORT_TOP_FIVE, APPS, YELLOW_CAB } from '../data/yellow-cap';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawGridLine } from '../lib/canvas/grid';

/*
 * Fig. 04 of Yellow Cap. Main verb: tension. Four strings hang slack on a zero line, the usual
 * top-five share of each fleet. One at a time they are pulled taut to how much more (right) or
 * less (left) airport rides bunch up. Uber / Lyft pull right, yellow cabs left. Then all go slack
 * and it starts again.
 */

const FLEET_NAMES = { [APPS]: 'UBER / LYFT', [YELLOW_CAB]: 'YELLOW CAB' };
const ROWS = AIRPORT_TOP_FIVE.map(({ fleet, airport, difference }) => ({
  label: `${FLEET_NAMES[fleet]} · ${airport.toUpperCase()}`,
  difference,
  isCab: fleet === YELLOW_CAB,
}));
const STRONGEST = Math.max(...ROWS.map(({ difference }) => difference));
const WEAKEST = Math.min(...ROWS.map(({ difference }) => difference));
const usual = (fleet: number) => AIRPORT_TOP_FIVE.find((row) => row.fleet === fleet)!.usual;

/** "+8.55", "−1.06", "0.00" */
function signed(value: number) {
  const text = Math.abs(value).toFixed(2);
  return text === '0.00' ? text : (value > 0 ? '+' : '−') + text;
}

const READOUT = [
  ['TOP 5 USUAL', `${usual(YELLOW_CAB)}% CAB · ${usual(APPS)}% APP`],
  ['STRONGEST PULL', signed(STRONGEST)],
];

// Share of the height between the zero label and the axis: the rows, and the two group names.
const ROW_AT = [0.2, 0.4, 0.68, 0.88];
const GROUP_AT = [0.08, 0.56];
const GROUPS = [FLEET_NAMES[APPS], FLEET_NAMES[YELLOW_CAB]];

const REACH = 0.7; // the strongest pull, as a share of the width right of zero
const TICK_EVERY = 2; // points
const NARROW = 50; // text sizes; a narrower figure has the row labels above the strings

// One round, s.
const REST = 1.2; // all slack
const NEXT = 1.5; // from one pull to the next
const SETTLE = 1.2; // the last pull, before the hold
const HOLD = 3;
const RELEASE = 1.2; // all go slack together
const RELEASE_AT = REST + NEXT * (ROWS.length - 1) + SETTLE + HOLD;
const ROUND = RELEASE_AT + RELEASE;

// A pull is a damped spring: fast, a small overshoot, then it settles.
const DAMPING = 8; // per s
const SWING = 9; // rad per s
const OVERSHOOT = Math.exp((-DAMPING * Math.PI) / SWING);
const COUNT = 0.6; // s, the number runs to its value
// Once taut, the string rings for a moment.
const RING = 2; // px
const RING_FADE = 1.6; // per s
const RING_SPEED = 32; // rad per s

const KNOT = 3; // px, radius

function readTokens() {
  const root = getComputedStyle(document.documentElement);
  const token = (name: string) => root.getPropertyValue(name).trim();
  const px = (name: string) => parseFloat(token(name)) * parseFloat(root.fontSize); // rem tokens
  const textSize = px('--text-label');
  return {
    font: `${token('--weight-regular')} ${textSize}px ${token('--font-label')}`,
    tracking: parseFloat(token('--tracking-figure')) * textSize,
    textSize,
    space1: px('--space-1'),
    space2: px('--space-2'),
    space5: px('--space-5'),
  };
}

export default defineFigure({
  // The same numbers as AIRPORT_TOP_FIVE, in words.
  ariaLabel:
    'Four strings pulled from a zero line, the usual top-five destination share of each fleet: 19.64% for yellow cabs, 7.17% for Uber and Lyft. Rides from the airports bunch up more than usual for Uber and Lyft: LaGuardia +8.55 points, JFK +4.54. For yellow cabs they bunch up less: LaGuardia −1.06 points, JFK −3.42.',
  // The readout, the zero line and the axis fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readTokens();
    const { textSize, tracking, space1, space2, space5 } = tokens;
    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = tokens.font;
    measure.letterSpacing = `${tracking}px`;
    const widest = (texts: string[]) =>
      Math.max(...texts.map((text) => measure.measureText(text).width));

    // Row labels sit at the left edge, in line with their strings. The zero line is as far left
    // as the labels and the longest pull to the left allow. One scale for all four strings.
    const narrow = width < textSize * NARROW;
    const valueWidth = widest(ROWS.map(({ difference }) => signed(difference))) + space2 * 2;
    const labelWidth = narrow ? 0 : widest(ROWS.map(({ label }) => label)) + space5;
    const leftPull = (REACH * -WEAKEST * (1 + OVERSHOOT)) / STRONGEST; // share of the right side
    const zeroX =
      Math.round((labelWidth + valueWidth + KNOT + leftPull * width) / (1 + leftPull)) + 0.5;
    const unit = ((width - zeroX) * REACH) / STRONGEST; // px per point

    const top = textSize * 2 + space2 + space5 + textSize + space2; // below readout and "USUAL"
    const axisY = Math.round(height - textSize - space2 - space1);
    const ticks: number[] = [];
    for (let point = -TICK_EVERY; zeroX + point * unit > 0; point -= TICK_EVERY) ticks.push(point);
    for (let point = TICK_EVERY; zeroX + point * unit < width; point += TICK_EVERY) {
      ticks.push(point);
    }

    return {
      ...tokens,
      width,
      narrow,
      zeroX,
      unit,
      top,
      axisY,
      keyWidth: widest(READOUT.map(([key]) => key)) + space5,
      rowY: ROW_AT.map((at) => Math.round(lerp(top, axisY, at)) + 0.5),
      groupY: GROUP_AT.map((at) => lerp(top, axisY, at)),
      tickX: ticks.map((point) => Math.round(zeroX - 0.5 + point * unit)),
      sag: Math.min(space5, (axisY - top) * 0.06), // how far a slack string hangs
      values: ROWS.map(() => ({ hundredths: NaN, text: '' })),
    };
  },

  draw(ctx, state, { progress, idle, colors }) {
    const { width, narrow, zeroX, unit, top, axisY, rowY, sag, values } = state;
    const { textSize, tracking, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    const still = progress.enter === 1 && idle === 0; // reduced motion: all taut
    const time = idle % ROUND;
    const released = still ? 0 : easeInOutCubic(clamp01((time - RELEASE_AT) / RELEASE));
    const capMiddle = textSize * 0.36; // from the baseline of the text to the middle of its capitals
    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // Axis: a faint guide and a tick every two points, the zero line, the unit.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.grid;
    for (let i = 0; i < state.tickX.length; i++) {
      drawGridLine(ctx, state.tickX[i], width, axisY, space1);
    }
    ctx.fillStyle = colors.dim;
    for (let i = 0; i < state.tickX.length; i++) ctx.fillRect(state.tickX[i], axisY, 1, space1);
    ctx.fillRect(zeroX - 0.5, top, 1, axisY + space1 - top);
    ctx.textAlign = 'center';
    ctx.fillText('USUAL', zeroX + tracking / 2, top - space2); // tracking follows the last letter too
    ctx.textAlign = 'right';
    ctx.fillText(
      'POINTS VS. USUAL TOP 5',
      width + tracking,
      axisY + space1 + space2 + textSize * 0.72,
    );
    ctx.textAlign = 'left';
    if (!narrow) {
      for (let group = 0; group < GROUPS.length; group++) {
        ctx.fillText(GROUPS[group], 0, state.groupY[group] + capMiddle);
      }
    }

    for (let row = 0; row < ROWS.length; row++) {
      const { label, difference, isCab } = ROWS[row];
      const y = rowY[row];
      const direction = Math.sign(difference);

      // How far the string is pulled: 0 slack, 1 at its value, a little over 1 in the overshoot.
      const since = time - REST - row * NEXT; // s since its pull started
      const spring = still
        ? 1
        : since > 0
          ? 1 - Math.exp(-DAMPING * since) * Math.cos(SWING * since)
          : 0;
      const pull = spring * (1 - released);
      const slack = clamp01(1 - pull);
      const ring =
        since > 0 && !still
          ? RING * Math.exp(-RING_FADE * since) * Math.sin(RING_SPEED * since) * clamp01(pull)
          : 0;
      const knotX = zeroX + difference * unit * pull;
      const reach = knotX - zeroX;

      // Row label: at the left edge, or above the string in a narrow figure.
      ctx.globalAlpha = shown * 0.75;
      ctx.fillStyle = colors.ink;
      ctx.fillText(label, 0, narrow ? y - sag : y + capMiddle);

      // The string: a hanging loop while slack, a straight line when taut.
      const isAccent = difference === STRONGEST;
      const strength = isAccent ? 1 : isCab ? 0.5 : 0.85;
      ctx.strokeStyle = ctx.fillStyle = isAccent ? colors.accent : colors.ink;
      ctx.globalAlpha = shown * strength * lerp(0.45, 1, clamp01(pull));
      const hang = sag * 1.6 * slack + ring / 0.75; // a curve passes at 3/4 of this
      ctx.beginPath();
      ctx.moveTo(zeroX, y);
      ctx.bezierCurveTo(
        zeroX + reach / 3 + direction * sag * slack,
        y + hang,
        zeroX + (reach * 2) / 3 - direction * sag * slack,
        y + hang,
        knotX,
        y,
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(knotX, y, KNOT, 0, Math.PI * 2);
      ctx.fill();

      // Its value runs to the exact number and stops there.
      const counted =
        still || since > 0
          ? difference * (still ? 1 : easeOutCubic(clamp01(since / COUNT))) * (1 - released)
          : 0;
      const hundredths = Math.round(counted * 100);
      if (hundredths !== values[row].hundredths) {
        values[row].hundredths = hundredths;
        values[row].text = signed(hundredths / 100);
      }
      ctx.globalAlpha = shown * clamp01(pull * 4);
      ctx.fillStyle = colors.ink;
      ctx.textAlign = direction > 0 ? 'left' : 'right';
      ctx.fillText(
        values[row].text,
        knotX + direction * (KNOT + space2) + (direction > 0 ? 0 : tracking),
        y + capMiddle,
      );
      ctx.textAlign = 'left';
    }

    // Readout: dim key, bright value.
    ctx.globalAlpha = shown;
    for (let line = 0; line < READOUT.length; line++) {
      const lineY = textSize + line * (textSize + space2);
      ctx.fillStyle = colors.dim;
      ctx.fillText(READOUT[line][0], 0, lineY);
      ctx.fillStyle = colors.ink;
      ctx.fillText(READOUT[line][1], state.keyWidth, lineY);
    }
  },
});
