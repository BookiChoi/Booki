import { AIRPORT_TOP_FIVE, APPS, YELLOW_CAB } from '../data/yellow-cap';
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawGridLine } from '../lib/canvas/grid';

/*
 * Fig. 04 of Yellow Cap. Main verb: tension. Four strings on a zero line, the share of each
 * fleet's pickups in its five busiest zones, are pulled taut along their track to how much more (right) or less (left)
 * airport rides bunch up. Uber / Lyft pull right, yellow cabs left. They stay taut; one at a
 * time they are plucked and ring for a moment. The pointer plucks them too, like the strings of
 * a guitar: a string follows it for a few px, and swings back to its place when let go. The
 * ends of a string, its value, never move.
 */

const FLEET_NAMES = { [APPS]: 'UBER / LYFT', [YELLOW_CAB]: 'YELLOW CAB' };
const ROWS = AIRPORT_TOP_FIVE.map(({ fleet, airport, difference }) => ({
  label: airport.toUpperCase(),
  difference,
  isCab: fleet === YELLOW_CAB,
}));
// The rows come in groups of two, one group per fleet.
const GROUPS = [FLEET_NAMES[APPS], FLEET_NAMES[YELLOW_CAB]];
const GROUP_SIZE = ROWS.length / GROUPS.length;
const STRONGEST = Math.max(...ROWS.map(({ difference }) => difference));
const topPickups = (fleet: number) => AIRPORT_TOP_FIVE.find((row) => row.fleet === fleet)!.topPickups;
const BASELINE = 'TOP 5 PICKUPS';

/** "+8.55", "−1.06", "0.00" */
function signed(value: number, digits = 2) {
  const text = Math.abs(value).toFixed(digits);
  return Number(text) === 0 ? text : (value > 0 ? '+' : '−') + text;
}

const READOUT = [
  [BASELINE, `CAB ${topPickups(YELLOW_CAB)}% · UBER / LYFT ${topPickups(APPS)}%`],
  ['STRONGEST PULL', signed(STRONGEST)],
];

// One scale for all four strings, in points.
const LOW = -4;
const HIGH = 9;
const TICK_EVERY = 0.5; // on the tracks
const NUMBER_EVERY = 2; // taller ticks, and the numbers under the axis
const NUMBERS: number[] = [];
for (let point = LOW; point <= HIGH; point += NUMBER_EVERY) NUMBERS.push(point);
const UNIT_LABEL = `POINTS VS. ${BASELINE}`;

// Rows, as shares of the height between the readout and the axis.
const ROW_GAP = 0.2; // within a group
const GROUP_GAP = 0.3; // from the last row of a group to the first of the next
const HEADER_GAP = 0.06; // from the name of a group to its first row

const TRACK_ALPHA = 0.15;
const TRACK_TICK_ALPHA = 0.3;
const AXIS_ALPHA = 0.4;

const NEXT = 0.25; // s, from one pull to the next: all taut within 2 s
const PLUCK_AT = 2; // s, the first pluck
const PLUCK_EVERY = 1.5; // s, from one string to the next
const PLUCKS = ROWS.length * PLUCK_EVERY; // s, until a string is plucked again
const PLUCK = 2.5; // px
const PLUCK_FADE = 3; // per s
// The pointer on a string: it bends toward the pointer, and is a damped spring once let go.
const REACH = 12; // px, how far the pointer takes a string
const STIFFNESS = 1600; // per s²
const FRICTION = 7; // per s
const SUBSTEPS = 4; // of a frame, for the spring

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
const STRING = 2; // px
const STRONGEST_STRING = 3; // px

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
    space3: px('--space-3'),
    space4: px('--space-4'),
    space5: px('--space-5'),
  };
}

export default defineFigure({
  // The same numbers as AIRPORT_TOP_FIVE, in words.
  ariaLabel:
    'Four strings pulled from a zero line, the share of all pickups in the five busiest pickup zones of each fleet: 19.64% for yellow cabs, 7.17% for Uber and Lyft. Each string is the share of airport rides that go to the top five destinations, compared with that line. For Uber and Lyft it is higher: LaGuardia +8.55 points, JFK +4.54. For yellow cabs it is lower: LaGuardia −1.06 points, JFK −3.42.',
  // The readout, the tracks and the axis fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },
  pointer: true,

  setup({ width, height }) {
    const tokens = readTokens();
    const { textSize, tracking, space1, space2, space3, space4, space5 } = tokens;
    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = tokens.font;
    measure.letterSpacing = `${tracking}px`;
    const widthOf = (text: string) => measure.measureText(text).width - tracking;
    const widest = (texts: string[]) => Math.max(...texts.map(widthOf));
    const cap = textSize * 0.72; // height of the capitals

    // Left to right: row labels, the tracks from LOW to HIGH, room for the value of the strongest
    // pull. A value left of its knot must stay clear of its row label; that can move the tracks.
    const valueRoom = KNOT + space2 + widest(ROWS.map(({ difference }) => signed(difference)));
    const farthest = STRONGEST * (1 + OVERSHOOT);
    let left = Math.ceil(widest(ROWS.map(({ label }) => label)) + space5);
    let unit = 0; // px per point
    for (let pass = 0; pass < 4; pass++) {
      unit = (width - valueRoom - left) / (farthest - LOW);
      for (const { label, difference } of ROWS) {
        if (difference >= 0) continue;
        const reach = (difference * (1 + OVERSHOOT) - LOW) * unit; // of the knot, from the left
        left = Math.max(left, Math.ceil(widthOf(label) + space3 + valueRoom - reach));
      }
    }
    const x = (point: number) => left + (point - LOW) * unit;
    const zeroX = Math.round(x(0)) + 0.5;

    // Top to bottom: readout, the rows, the axis with its numbers and its unit. The rows, with
    // the name of the first group, sit in the middle of the space between readout and axis.
    const top = textSize * 2 + space2 + space5; // below the readout
    const axisY = Math.round(height - space1 * 4 - textSize * 2);
    const plot = axisY - top;
    const headerGap = Math.max(HEADER_GAP * plot, textSize + space1);
    const block = headerGap + (ROW_GAP * (ROWS.length - GROUPS.length) + GROUP_GAP) * plot;
    const rowY: number[] = [];
    const groupY: number[] = [];
    let at = top + (plot - block) / 2;
    for (let row = 0; row < ROWS.length; row++) {
      if (row % GROUP_SIZE === 0) {
        if (row) at += GROUP_GAP * plot - headerGap;
        groupY.push(at + cap / 2);
        at += headerGap;
      } else {
        at += ROW_GAP * plot;
      }
      rowY.push(Math.round(at) + 0.5);
    }
    // The name of the zero line sits above the name of the first group; the zero line starts below it.
    const baselineY = Math.max(groupY[0] - cap - space4, top + cap);

    // Ticks of a track: [x, half height], taller at the numbers.
    const ticks: number[] = [];
    for (let i = 0; i <= (HIGH - LOW) / TICK_EVERY; i++) {
      const point = LOW + i * TICK_EVERY;
      ticks.push(Math.round(x(point)), point % NUMBER_EVERY === 0 ? space1 : space1 / 2);
    }

    return {
      ...tokens,
      width,
      cap,
      left,
      right: x(HIGH),
      unit,
      zeroX,
      baselineY,
      axisY,
      rowY,
      groupY,
      ticks: Float32Array.from(ticks),
      numberX: NUMBERS.map((point) => Math.round(x(point))),
      numbers: NUMBERS.map((point) => signed(point, 0)),
      unitX: x(LOW) - widthOf(signed(LOW, 0)) / 2, // in line with the first number
      valueWidth: valueRoom - KNOT - space2,
      keyWidth: widest(READOUT.map(([key]) => key)) + space5,
      sag: Math.min(space5, ROW_GAP * plot * 0.25), // how far a slack string hangs
      values: ROWS.map(() => ({ hundredths: NaN, text: '' })),
      // What the pointer has done to each string: how far it is bent (px, down is positive),
      // where, and how fast it moves. The only memory from frame to frame.
      strings: ROWS.map(() => ({ bend: 0, speed: 0, at: 0, held: false, over: false, side: 0 })),
    };
  },

  draw(ctx, state, { progress, idle, still, colors, step, pointer }) {
    const { width, cap, left, right, unit, zeroX, baselineY, axisY, rowY, ticks, sag, values } = state;
    const { textSize, tracking, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: all taut
    const released = 0;
    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineCap = 'butt';

    // A faint guide at every number, then the zero line.
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.grid;
    for (let i = 0; i < state.numberX.length; i++) {
      drawGridLine(ctx, state.numberX[i], width, axisY, space1);
    }
    ctx.fillStyle = colors.dim;
    ctx.fillRect(zeroX - 0.5, baselineY + space2, 1, axisY - baselineY - space2);
    ctx.textAlign = 'center';
    ctx.fillText(BASELINE, zeroX + tracking / 2, baselineY); // tracking follows the last letter too

    // Axis: a mark and a number every two points, the unit below them.
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = shown * AXIS_ALPHA;
    ctx.fillRect(left, axisY, right - left, 1);
    for (let i = 0; i < state.numberX.length; i++) ctx.fillRect(state.numberX[i], axisY, 1, space1);
    const numberY = axisY + space1 * 2 + cap;
    ctx.fillStyle = colors.dim;
    ctx.globalAlpha = shown;
    for (let i = 0; i < state.numbers.length; i++) {
      ctx.fillText(state.numbers[i], state.numberX[i] + tracking / 2, numberY);
    }
    ctx.textAlign = 'left';
    ctx.fillText(UNIT_LABEL, state.unitX, numberY + space1 + textSize);

    // Names of the two fleets, each above its rows.
    ctx.fillStyle = colors.ink;
    for (let group = 0; group < GROUPS.length; group++) {
      ctx.fillText(GROUPS[group], 0, state.groupY[group]);
    }

    for (let row = 0; row < ROWS.length; row++) {
      const { label, difference, isCab } = ROWS[row];
      const y = rowY[row];
      const direction = Math.sign(difference);

      // How far the string is pulled: 0 slack, 1 at its value, a little over 1 in the overshoot.
      const since = idle - row * NEXT; // s since its pull started
      // s since it was last plucked; negative before its first pluck
      const first = idle - PLUCK_AT - row * PLUCK_EVERY;
      const plucked = first < 0 ? -1 : first % PLUCKS;
      const spring = still
        ? 1
        : since > 0
          ? 1 - Math.exp(-DAMPING * since) * Math.cos(SWING * since)
          : 0;
      const pull = spring * (1 - released);
      const slack = clamp01(1 - pull);
      const ring = still
        ? 0
        : (since > 0 ? RING * Math.exp(-RING_FADE * since) * Math.sin(RING_SPEED * since) * clamp01(pull) : 0) +
          (plucked >= 0 ? PLUCK * Math.exp(-PLUCK_FADE * plucked) * Math.sin(RING_SPEED * plucked) : 0);
      const knotX = zeroX + difference * unit * pull;
      const reach = knotX - zeroX;

      // The pointer: near the string it takes the string along; across it in one frame, it plucks.
      const string = state.strings[row];
      const away = pointer.y - y;
      const over =
        pointer.active && pull > 0.95 && pointer.x > Math.min(zeroX, knotX) + KNOT && pointer.x < Math.max(zeroX, knotX) - KNOT;
      if (over && Math.abs(away) <= REACH) {
        string.held = true;
        string.bend = away;
        string.speed = 0;
        string.at = pointer.x;
      } else {
        if (over && string.over && !string.held && string.side * away < 0) {
          string.bend = Math.sign(away) * REACH * 0.7;
          string.speed = 0;
          string.at = pointer.x;
        }
        string.held = false;
        for (let i = 0; i < SUBSTEPS; i++) {
          const dt = step / SUBSTEPS;
          string.speed += (-STIFFNESS * string.bend - FRICTION * string.speed) * dt;
          string.bend += string.speed * dt;
        }
        if (Math.abs(string.bend) < 0.05 && Math.abs(string.speed) < 2) string.bend = string.speed = 0;
      }
      string.over = over;
      string.side = away;
      if (still) string.bend = 0;

      // Its track: a thin line with a tick every half point, cut where the value stands.
      const valueX = knotX + direction * (KNOT + space2);
      const cutFrom = pull > 0 ? Math.min(valueX, valueX + direction * state.valueWidth) - space1 : 0;
      const cutTo = pull > 0 ? Math.max(valueX, valueX + direction * state.valueWidth) + space1 : 0;
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * TRACK_ALPHA;
      if (cutTo > cutFrom && cutFrom < right) {
        ctx.fillRect(left, y - 0.5, Math.max(cutFrom - left, 0), 1);
        ctx.fillRect(cutTo, y - 0.5, Math.max(right - cutTo, 0), 1);
      } else {
        ctx.fillRect(left, y - 0.5, right - left, 1);
      }
      ctx.globalAlpha = shown * TRACK_TICK_ALPHA;
      for (let i = 0; i < ticks.length; i += 2) {
        if (ticks[i] >= cutFrom && ticks[i] <= cutTo) continue;
        ctx.fillRect(ticks[i], y - ticks[i + 1], 1, ticks[i + 1] * 2);
      }
      ctx.fillStyle = colors.dim;
      ctx.globalAlpha = shown;
      ctx.fillText(label, 0, y + cap / 2);

      // The string: a hanging loop while slack, a straight line when taut.
      const isStrongest = difference === STRONGEST;
      ctx.strokeStyle = ctx.fillStyle = isStrongest ? colors.accent : colors.ink;
      ctx.lineWidth = isStrongest ? STRONGEST_STRING : STRING;
      ctx.globalAlpha = shown * (isCab ? 0.5 : 1) * lerp(0.45, 1, clamp01(pull));
      const hang = sag * 1.6 * slack + ring / 0.75; // a curve passes at 3/4 of this
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(zeroX, y);
      if (string.bend) {
        // Bent by the pointer: straight from both ends to where it was taken.
        ctx.lineTo(string.at, y + string.bend);
        ctx.lineTo(knotX, y);
      } else {
        ctx.bezierCurveTo(
          zeroX + reach / 3 + direction * sag * slack,
          y + hang,
          zeroX + (reach * 2) / 3 - direction * sag * slack,
          y + hang,
          knotX,
          y,
        );
      }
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
        valueX + (direction > 0 ? 0 : tracking),
        y + cap / 2,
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
