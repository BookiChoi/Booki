import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawGridLine } from '../lib/canvas/grid';

/*
 * Fig. 02 of Yellow Cap. Main verb: split. One line of rides comes in from the left and splits
 * into two lanes that never touch again: yellow cabs and Uber / Lyft. The lanes are as thick as
 * their ride counts, on one scale. Marks keep travelling along the line and each takes one lane.
 */

// Verified (BA-Portfolio Projects/nyc-taxi-trips, main 69b1905): rides in millions,
// Oct 2025 – Sep 2026. Nothing else in this figure is data.
const YELLOW_RIDES = 46.5;
const APP_RIDES = 253.4;
const MONTHS = 12;

const LANES = [
  { label: 'YELLOW CAB', value: '46.5M', rides: YELLOW_RIDES },
  { label: 'UBER / LYFT', value: '253.4M', rides: APP_RIDES },
];
const YELLOW_SHARE = YELLOW_RIDES / (YELLOW_RIDES + APP_RIDES);

// Share of the width
const SPLIT_AT = 0.2; // the line splits here
const APART_AT = 0.4; // the lanes run straight from here
const BRACKET_AT = 0.72;
const EDGE = 0.06; // marks fade in and out over this much at each end

// Share of the height between the readout and the month ticks
const APP_LANE = 0.28; // thickness of the Uber / Lyft lane; the yellow cab lane follows from it
const LANE_GAP = 0.3;
const MAX_LANE = 0.2; // of the width, for a high window

const SPEED = 60; // px per second, marks
const MARK_SPACING = 3; // mark lengths between two marks on the line
const STEPS = 24; // straight pieces in the curve of a lane
const LANE_FILL = 0.12; // opacity of the inside of a lane

// Settle, ms: the labels, one after the other.
const LABEL_STEP = 150;
const LABEL_TIME = 300;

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
  ariaLabel:
    'One line of rides splits into two lanes that stay apart, with a bracket between them labelled "never mixed". The yellow cab lane is thin: 46.5 million rides. The Uber and Lyft lane is about five times as thick: 253.4 million rides. Twelve month ticks run below, from October 2025 to September 2026.',
  // The line draws on, then the lanes part, then the labels. After that it runs without an end.
  durations: { enter: 800, build: 1400, event: 0, settle: 900 },

  setup({ width, height, random }) {
    const tokens = readTokens();
    const { textSize, space1, space2, space5 } = tokens;
    const top = textSize * 3 + space2 * 2 + space5; // below the readout
    const ticksY = Math.round(height - textSize - space2 - space1); // month ticks, labels below
    const room = Math.max(ticksY - space5 - top, 0);

    // One scale for both lanes.
    const appLane = Math.min(room * APP_LANE, width * MAX_LANE);
    const thickness = [(appLane * YELLOW_RIDES) / APP_RIDES, appLane];
    const gap = room * LANE_GAP;
    const stackTop = top + (room - thickness[0] - gap - appLane) / 2 + textSize; // label above
    const centers = [stackTop + thickness[0] / 2, stackTop + thickness[0] + gap + appLane / 2];
    const lineY = Math.round(stackTop + thickness[0] + gap / 2) + 0.5;

    const splitX = Math.round(width * SPLIT_AT);
    const apartX = Math.round(width * APART_AT);
    const markLength = space2;
    const count = Math.max(Math.round(width / (markLength * MARK_SPACING)), 1);

    return {
      ...tokens,
      width,
      height,
      lineY,
      splitX,
      apartX,
      ticksY,
      markLength,
      centers,
      thickness,
      bracketX: Math.round(width * BRACKET_AT) + 0.5,
      lap: width / SPEED, // s, for a mark to cross the figure
      // The curve of a lane: x, and how far the lane has parted there (0 to 1).
      curveX: Float32Array.from({ length: STEPS + 1 }, (_, i) => lerp(splitX, apartX, i / STEPS)),
      curve: Float32Array.from({ length: STEPS + 1 }, (_, i) => easeInOutCubic(i / STEPS)),
      monthX: Float32Array.from({ length: MONTHS }, (_, month) =>
        Math.round(lerp(apartX, width, (month + 0.5) / MONTHS)),
      ),
      dash: [space1, space1],
      solid: [] as number[],
      // A fixed set of marks. Each has its place in the queue, its lane and its place across it.
      marks: Array.from({ length: count }, (_, i) => ({
        start: (i + random() * 0.4) / count,
        lane: Math.floor((i + 1) * YELLOW_SHARE) > Math.floor(i * YELLOW_SHARE) ? 0 : 1,
        across: random() - 0.5,
      })),
    };
  },

  draw(ctx, state, { progress, elapsed, idle, colors }) {
    const { width, lineY, splitX, apartX, ticksY, markLength, centers, thickness } = state;
    const { curveX, curve, monthX, marks, dash, solid } = state;
    const { textSize, space1, space2 } = state;
    const time = (elapsed.enter + elapsed.build + elapsed.settle) / 1000 + idle; // s
    const drawn = width * easeOutCubic(progress.enter); // the line, from the left
    const apart = easeInOutCubic(progress.build); // the lanes, 0 together to 1 apart
    const label = (index: number) =>
      easeOutCubic(clamp01((elapsed.settle - index * LABEL_STEP) / LABEL_TIME));
    const capMiddle = textSize * 0.36; // from the baseline of the text to the middle of its capitals
    ctx.lineWidth = 1;
    ctx.font = state.font;
    ctx.letterSpacing = `${state.tracking}px`;

    // Faint guides, one per month.
    ctx.globalAlpha = label(3);
    ctx.fillStyle = colors.grid;
    for (let month = 0; month < MONTHS; month++) {
      drawGridLine(ctx, monthX[month], width, ticksY, space1);
    }

    // The line, up to the split. Until the lanes part it runs on to the right edge.
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.dim;
    ctx.fillRect(0, lineY - 0.5, Math.min(drawn, apart ? splitX : width), 1);

    // The lanes: thin and together at the split, full and apart from `apartX` on.
    if (apart) {
      for (let lane = 0; lane < LANES.length; lane++) {
        const shift = (centers[lane] - lineY) * apart;
        const grow = (thickness[lane] - 1) * apart;
        ctx.beginPath();
        for (let i = 0; i <= STEPS; i++) {
          ctx.lineTo(curveX[i], lineY + shift * curve[i] - (1 + grow * curve[i]) / 2);
        }
        ctx.lineTo(width, lineY + shift - (1 + grow) / 2);
        ctx.lineTo(width, lineY + shift + (1 + grow) / 2);
        for (let i = STEPS; i >= 0; i--) {
          ctx.lineTo(curveX[i], lineY + shift * curve[i] + (1 + grow * curve[i]) / 2);
        }
        ctx.fillStyle = ctx.strokeStyle = lane === 0 ? colors.accent : colors.ink;
        ctx.globalAlpha = LANE_FILL;
        ctx.fill();
        // Edges only, not the open end at the right.
        ctx.globalAlpha = lane === 0 ? 1 : 0.5;
        ctx.beginPath();
        for (let i = 0; i <= STEPS; i++) {
          ctx.lineTo(curveX[i], lineY + shift * curve[i] - (1 + grow * curve[i]) / 2);
        }
        ctx.lineTo(width, lineY + shift - (1 + grow) / 2);
        ctx.moveTo(curveX[0], lineY + 0.5);
        for (let i = 1; i <= STEPS; i++) {
          ctx.lineTo(curveX[i], lineY + shift * curve[i] + (1 + grow * curve[i]) / 2);
        }
        ctx.lineTo(width, lineY + shift + (1 + grow) / 2);
        ctx.stroke();
      }
    }

    // The divider slides in from above and stays at the split.
    const divider = easeOutCubic(clamp01(progress.build * 3));
    ctx.globalAlpha = divider;
    ctx.fillStyle = colors.ink;
    ctx.fillRect(splitX, lineY - space2 - 0.5 - (1 - divider) * space2, 1, space2 * 2 + 1);

    // Marks travel along the line. At the split each one takes its lane and keeps its place in it.
    let accent = false;
    for (let i = 0; i < marks.length; i++) {
      const { start, lane, across } = marks[i];
      const along = (time / state.lap + start) % 1;
      const x = along * (width + markLength) - markLength;
      if (x > drawn) continue;
      const parted = apart * easeInOutCubic(clamp01((x - splitX) / (apartX - splitX)));
      const y =
        lineY +
        (centers[lane] - lineY) * parted +
        across * Math.max(thickness[lane] - space1, 0) * parted;
      const isAccent = lane === 0 && x >= splitX && apart > 0;
      if (isAccent !== accent) ctx.fillStyle = isAccent ? colors.accent : colors.ink;
      accent = isAccent;
      ctx.globalAlpha = clamp01(Math.min(along, 1 - along) / EDGE);
      ctx.fillRect(x, Math.round(y - 0.5), markLength, 1);
    }

    // Bracket across the gap between the lanes.
    const gapTop = centers[0] + thickness[0] / 2 + space2;
    const gapBottom = centers[1] - thickness[1] / 2 - space2;

    // Lane labels, above each lane where it starts to run straight. In a low figure the gap has
    // no room for a label and the bracket: the second label goes below its lane.
    const tight = gapBottom - gapTop < textSize * 4;
    ctx.fillStyle = colors.dim;
    for (let lane = 0; lane < LANES.length; lane++) {
      const edge = thickness[lane] / 2 + space2;
      ctx.globalAlpha = label(lane);
      ctx.fillText(
        LANES[lane].label,
        apartX,
        lane && tight ? centers[lane] + edge + textSize * 0.72 : centers[lane] - edge,
      );
    }
    const { bracketX } = state;
    ctx.globalAlpha = label(2);
    ctx.strokeStyle = colors.dim;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(bracketX, gapTop);
    ctx.lineTo(bracketX, gapBottom);
    ctx.stroke();
    ctx.setLineDash(solid);
    ctx.beginPath();
    ctx.moveTo(bracketX - space1, gapTop + 0.5);
    ctx.lineTo(bracketX + space1, gapTop + 0.5);
    ctx.moveTo(bracketX - space1, gapBottom - 0.5);
    ctx.lineTo(bracketX + space1, gapBottom - 0.5);
    ctx.stroke();
    ctx.fillStyle = colors.ink;
    ctx.fillText('NEVER MIXED', bracketX + space2, (gapTop + gapBottom) / 2 + capMiddle);

    // Month ticks under the lanes. They do not move and carry no values.
    ctx.globalAlpha = label(3);
    ctx.fillStyle = colors.dim;
    for (let month = 0; month < MONTHS; month++) ctx.fillRect(monthX[month], ticksY, 1, space1);
    const monthsY = ticksY + space1 + space2 + textSize * 0.72; // capital height below the ticks
    ctx.fillText('OCT 2025', monthX[0], monthsY);
    ctx.textAlign = 'right';
    // The tracking also follows the last letter: take it off to end on the last tick.
    ctx.fillText('SEP 2026', monthX[MONTHS - 1] + 1 + state.tracking, monthsY);
    ctx.textAlign = 'left';

    // Readout: dim key, bright value.
    const valueX = textSize * 9;
    ctx.globalAlpha = easeOutCubic(clamp01(elapsed.enter / LABEL_TIME));
    for (let row = 0; row < 3; row++) {
      const y = textSize + row * (textSize + space2);
      ctx.fillStyle = colors.dim;
      ctx.fillText(row < 2 ? LANES[row].label : 'MONTHS', 0, y);
      ctx.fillStyle = colors.ink;
      ctx.fillText(row < 2 ? LANES[row].value : String(MONTHS), valueX, y);
    }
  },
});
