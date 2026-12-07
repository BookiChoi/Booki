import { VALIDATION } from '../data/yellow-cap';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';

/*
 * Fig. 07 of Yellow Cap. Main verb: gate. Checks wait in a queue, pass the checker one after the
 * other, and each settles into its cell of a grid: 775 cells, column by column. None drops into
 * the bracket under the gate. The full grid holds, fades from the left, and the queue fills again.
 */

const CHECKS = VALIDATION.checks;
const COLUMNS = 31;
const ROWS = CHECKS / COLUMNS; // 25: the grid has exactly one cell per check
const BATCH = 8; // checks that one dot of the queue stands for
const QUEUE = 30; // dots of the queue on screen, at most

const pad = (count: number) => String(count).padStart(3, '0');
const CHECKED = Array.from({ length: CHECKS + 1 }, (_, count) => `${pad(count)}/${CHECKS}`);
const OUTSIDE = String(VALIDATION.outsideTolerance);
const READOUT = [
  ['CHECKED', ''],
  ['OUTSIDE TOLERANCE', OUTSIDE],
  [
    'CRITIC OBJECTIONS',
    `${VALIDATION.objections} · ACCEPTED ${VALIDATION.accepted} · PARTLY ${VALIDATION.partlyAccepted}`,
  ],
];
const ALL_PASSED = 'ALL PASSED';

// One round, s.
const LEAD = 2.5; // the queue walks up to the gate
const FILL = 8; // all checks pass
const FLY = 0.45; // a check, from the gate to its cell
const HOLD = 3;
const ROUND = LEAD + FILL + FLY + HOLD;
const RATE = CHECKS / FILL; // checks per s
const QUEUE_RATE = RATE / BATCH; // dots of the queue per s
const LIT = 0.25; // share of its flight for which a check keeps the accent
// The grid of the round before fades while the queue walks up: column by column, from the left.
const FADE_STEP = 0.03; // s, from one column to the next
const FADE = 0.4; // s, one column

const PASSED_ALPHA = 0.7;
const QUEUE_ALPHA = 0.5;
const GRID_WIDTH = 0.58; // of the figure, at most
const GATE_AT = 0.7; // place of the gate between the left edge and the grid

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
    space5: px('--space-5'),
    space7: px('--space-7'),
  };
}

export default defineFigure({
  // The same numbers as VALIDATION, in words.
  ariaLabel:
    'A queue of checks passes a gate labelled checker and fills a grid of 775 dots, 31 columns by 25 rows. All 775 checks pass; the bracket for checks outside tolerance stays empty, at 0. The critic raised 8 main objections: 7 accepted, 1 partly accepted.',
  // The readout, the gate and the empty bracket fade in. After that it runs in rounds, without an
  // end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readTokens();
    const { textSize, tracking, space1, space2, space3, space5, space7 } = tokens;
    const measure = document.createElement('canvas').getContext('2d')!;
    measure.font = tokens.font;
    measure.letterSpacing = `${tracking}px`;
    const widthOf = (text: string) => measure.measureText(text).width - tracking;
    const cap = textSize * 0.72; // height of the capitals

    // The grid: right of the gate, as large as the space below the readout allows.
    const top = textSize * READOUT.length + space2 * (READOUT.length - 1) + space5;
    const cell = Math.min((width * GRID_WIDTH) / COLUMNS, (height - top) / ROWS);
    const radius = Math.max(cell * 0.3, 2);
    const gridLeft = width - cell * COLUMNS;
    const gridTop = top + (height - top - cell * ROWS) / 2;
    const cellX = new Float32Array(CHECKS);
    const cellY = new Float32Array(CHECKS);
    for (let i = 0; i < CHECKS; i++) {
      cellX[i] = gridLeft + (Math.floor(i / ROWS) + 0.5) * cell;
      cellY[i] = gridTop + ((i % ROWS) + 0.5) * cell;
    }

    // The gate, on the line of the queue: two posts with an opening between them.
    const gateX = Math.round(gridLeft * GATE_AT) + 0.5;
    const lineY = Math.round(gridTop + (cell * ROWS) / 2) + 0.5;
    const opening = Math.max(radius * 2.5, space3); // half of it
    const post = Math.min(space7, (cell * ROWS) / 2 - opening - textSize - space2); // length
    // Under it, the bracket for checks outside tolerance. It stays empty.
    const bracketWidth = Math.max(space7, radius * 8);
    const bracketTop = lineY + opening + post + space3;
    const bracketHeight = Math.max(radius * 4, space5);
    const labelWidth = widthOf(READOUT[1][0]);

    return {
      ...tokens,
      cap,
      radius,
      cellX,
      cellY,
      gateX,
      lineY,
      opening,
      post,
      bracketWidth,
      bracketTop,
      bracketHeight,
      // Centred under the gate, between the left edge and the grid.
      labelX: Math.max(
        Math.min(gateX - labelWidth / 2, gridLeft - space2 - labelWidth),
        0,
      ),
      spacing: Math.max(radius * 3, gateX / QUEUE), // of the dots of the queue
      keyWidth: Math.max(...READOUT.map(([key]) => widthOf(key))) + space5,
      checkedWidth: widthOf(CHECKED[CHECKS]),
      dash: [space1, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, colors }) {
    const { radius, cellX, cellY, gateX, lineY, opening, post, spacing } = state;
    const { textSize, tracking, space1, space2, cap } = state;
    const shown = easeOutCubic(progress.enter);
    const still = progress.enter === 1 && idle === 0; // reduced motion: the full grid
    const time = still ? ROUND : idle % ROUND;
    const since = time - LEAD; // s since the first check passed the gate
    const passed = still ? CHECKS : Math.min(Math.max(Math.floor(since * RATE) + 1, 0), CHECKS);
    const settled = still
      ? CHECKS
      : Math.min(Math.max(Math.floor((since - FLY) * RATE) + 1, 0), CHECKS);
    const TURN = Math.PI * 2;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // The line of the queue, the two posts of the gate and its name.
    ctx.fillStyle = colors.dim;
    ctx.globalAlpha = shown * 0.5;
    ctx.fillRect(0, lineY - 0.5, gateX, 1);
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.ink;
    for (let side = -1; side <= 1; side += 2) {
      const from = lineY + side * opening;
      ctx.fillRect(gateX - 0.5, Math.min(from, from + side * post), 1, post);
      const end = Math.round(from + side * post) - (side > 0 ? 1 : 0);
      ctx.fillRect(gateX - space1, end, space1 * 2, 1);
    }
    ctx.fillStyle = colors.dim;
    ctx.textAlign = 'center';
    ctx.fillText('CHECKER', gateX + tracking / 2, lineY - opening - post - space2);
    ctx.textAlign = 'left';
    // The scan line in the opening: accent, with a soft halo. It flickers while checks pass.
    const busy = !still && since > 0 && passed < CHECKS;
    ctx.fillStyle = colors.accent;
    ctx.globalAlpha = shown * 0.18;
    ctx.fillRect(gateX - 2.5, lineY - opening, 5, opening * 2);
    ctx.globalAlpha =
      shown * (busy ? 0.8 + 0.2 * Math.sin(idle * 40) : 0.7 + 0.15 * Math.sin(idle * 2));
    ctx.fillRect(gateX - 1, lineY - opening, 2, opening * 2);

    // The bracket for checks outside tolerance: dashed, empty, its count 0.
    const { bracketWidth, bracketTop, bracketHeight } = state;
    ctx.strokeStyle = colors.dim;
    ctx.globalAlpha = shown;
    ctx.setLineDash(state.dash);
    ctx.beginPath();
    ctx.moveTo(gateX - bracketWidth / 2, bracketTop);
    ctx.lineTo(gateX - bracketWidth / 2, bracketTop + bracketHeight);
    ctx.lineTo(gateX + bracketWidth / 2, bracketTop + bracketHeight);
    ctx.lineTo(gateX + bracketWidth / 2, bracketTop);
    ctx.stroke();
    ctx.setLineDash(state.solid);
    ctx.fillStyle = colors.ink;
    ctx.textAlign = 'center';
    ctx.fillText(OUTSIDE, gateX + tracking / 2, bracketTop + bracketHeight / 2 + cap / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.dim;
    ctx.fillText(READOUT[1][0], state.labelX, bracketTop + bracketHeight + space2 + cap);

    // The queue: each dot stands for a few checks. The one in the gate takes the accent.
    if (!still) {
      const first = Math.max(Math.ceil(since * QUEUE_RATE - 0.5), 0);
      const last = Math.min(first + QUEUE, Math.ceil(CHECKS / BATCH) - 1);
      for (let dot = first; dot <= last; dot++) {
        const x = gateX - (dot - since * QUEUE_RATE) * spacing;
        if (x < -radius) break;
        const inGate = x > gateX - spacing / 2;
        ctx.fillStyle = inGate ? colors.accent : colors.ink;
        ctx.globalAlpha = shown * (inGate ? 1 : QUEUE_ALPHA) * clamp01((x + radius) / spacing);
        ctx.beginPath();
        ctx.arc(x, lineY, radius, 0, TURN);
        ctx.fill();
      }
    }

    // The grid of the round before, fading column by column while the queue walks up.
    if (!still && idle >= ROUND && time < FADE + FADE_STEP * COLUMNS) {
      ctx.fillStyle = colors.ink;
      for (let column = 0; column < COLUMNS; column++) {
        const kept = 1 - clamp01((time - column * FADE_STEP) / FADE);
        if (!kept) continue;
        ctx.globalAlpha = shown * PASSED_ALPHA * kept;
        ctx.beginPath();
        for (let i = column * ROWS; i < (column + 1) * ROWS; i++) {
          ctx.moveTo(cellX[i] + radius, cellY[i]);
          ctx.arc(cellX[i], cellY[i], radius, 0, TURN);
        }
        ctx.fill();
      }
    }

    // Checks in their cells, and those on the way from the gate.
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = shown * PASSED_ALPHA;
    ctx.beginPath();
    for (let i = 0; i < settled; i++) {
      ctx.moveTo(cellX[i] + radius, cellY[i]);
      ctx.arc(cellX[i], cellY[i], radius, 0, TURN);
    }
    ctx.fill();
    for (let i = settled; i < passed; i++) {
      const flown = clamp01((since - i / RATE) / FLY);
      const place = easeInOutCubic(flown);
      const x = lerp(gateX, cellX[i], place);
      const y = lerp(lineY, cellY[i], place);
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * PASSED_ALPHA;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TURN);
      ctx.fill();
      if (flown < LIT) {
        ctx.fillStyle = colors.accent;
        ctx.globalAlpha = shown * (1 - flown / LIT);
        ctx.fill();
      }
    }

    // Readout: dim key, bright value. With the last check in its cell, the state word.
    ctx.globalAlpha = shown;
    for (let line = 0; line < READOUT.length; line++) {
      const y = textSize + line * (textSize + space2);
      ctx.fillStyle = colors.dim;
      ctx.fillText(READOUT[line][0], 0, y);
      ctx.fillStyle = colors.ink;
      ctx.fillText(line === 0 ? CHECKED[passed] : READOUT[line][1], state.keyWidth, y);
    }
    if (settled === CHECKS) {
      ctx.globalAlpha = shown * (still ? 1 : clamp01((since - FILL - FLY) / 0.3));
      ctx.fillText(ALL_PASSED, state.keyWidth + state.checkedWidth + state.space5, textSize);
    }
  },
});
