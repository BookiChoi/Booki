import { dramaMeanShare, genres, halves, meanShare } from '../data/netflix';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 02 of Netflix. Main verbs: sort, then cut. Eight bars, the average share of viewing of
 * seven genres and of Drama, slide into size order. A line is drawn at 5%: the seven genres at or
 * above it are tested, Drama is just below. Each tested genre then gets the question of the test:
 * first half to second half? That is one round, and every round is the same: after a short hold
 * the bars ease back to the order they came in, the line and the questions go with them, and
 * it plays again.
 */

const CUT = 5; // %, a genre with at least this average share is tested
// Largest first, as in the data; Drama, below the line, is last.
const BARS = [
  ...genres.map((genre) => ({ label: genre.toUpperCase(), share: meanShare[genre] })),
  { label: 'DRAMA', share: dramaMeanShare },
].map((bar) => ({ ...bar, value: `${bar.share.toFixed(2)}%`, tested: bar.share >= CUT }));
const COUNT = BARS.length;
const BELOW = ' · BELOW THE LINE';
const CUT_LABEL = `TESTED AT ${CUT}% OR MORE`;
const QUESTION = 'FIRST HALF → SECOND HALF';
const TYPED = Array.from({ length: QUESTION.length + 1 }, (_, n) => QUESTION.slice(0, n));
const KEYS = ['GENRES TESTED', 'HALF-YEARS', 'RULE', 'SHARE OF'];
const VALUES = [
  String(BARS.filter(({ tested }) => tested).length).padStart(2, '0'),
  String(halves.length).padStart(2, '0'),
  'SAME SWING EVERY YEAR',
  'HOURS WITH A KNOWN GENRE',
];

// One scale for all bars, %.
const HIGH = 35;
const NUMBERS = [0, 10, 20, 30];
const NUMBER_LABELS = NUMBERS.map((share) => `${share}%`);

// The order the bars start in: slot of each bar, top to bottom. Fixed, the same on every load.
const START = [2, 5, 0, 7, 4, 1, 6, 3];
// Sorting, one bar at a time: the largest bar goes to the top slot and the bars it passes move
// down one slot, then the second largest, and so on. SLOTS[k] = slot of each bar after k moves.
const SLOTS = [START];
for (let bar = 0; bar < COUNT; bar++) {
  const now = SLOTS[SLOTS.length - 1];
  if (now[bar] === bar) continue;
  SLOTS.push(now.map((slot, other) => (other === bar ? bar : slot >= bar && slot < now[bar] ? slot + 1 : slot)));
}
const MOVES = SLOTS.length - 1;

// One round, s: sort, the line, the cut, the questions, hold, back to the start. Under 6 s.
const LEAD = 0.3;
const MOVE = 0.25;
const DRAW = 0.3; // the line, top to bottom
const DIM = 0.3; // Drama dims, the others brighten
const TYPE = 0.4; // a question
const TYPE_STEP = 0.05; // from one row to the next
const HOLD = 1.5;
const BACK = 0.6; // to the start: the order the bars came in, no line, no questions
const DRAW_AT = LEAD + MOVE * MOVES;
const DIM_AT = DRAW_AT + DRAW;
const TYPE_AT = DIM_AT + DIM;
const BACK_AT = TYPE_AT + TYPE_STEP * (COUNT - 2) + TYPE + HOLD;
const ROUND = BACK_AT + BACK;

export default defineFigure({
  ariaLabel:
    'Eight bars, the average share of each genre in the viewing hours with a known genre, sorted by size: Crime & Thriller 30.94%, Comedy & Romance 20.65%, Animation 13.54%, Sci-Fi & Fantasy 9.56%, Action & Adventure 8.45%, Documentary & Reality 6.21%, Kids & Family 5.78%, Drama 4.88%. A line at 5%: the seven genres with 5% or more are tested, Drama is below the line. For each tested genre the question is the same: first half to second half? Genres tested: 7. Half-years: 7. Rule: the same swing every year.',
  // The figure fades in at the start of its round. Every round is the same.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height }) {
    const tokens = readLabelTokens();
    const { cap, space1, space2, space3, space5, widthOf } = tokens;
    const left = Math.ceil(Math.max(...BARS.map(({ label }) => widthOf(label))) + space5);
    const questionWidth = widthOf(`${QUESTION}  ?`);
    const right = Math.floor(width - questionWidth - space5);
    const unit = (right - left) / HIGH; // px per %

    // Top to bottom: readout, the name of the line, the bars, the axis with its numbers.
    const cutY = readoutHeight(tokens, KEYS.length) + space5 + cap;
    const numberY = height - 1;
    const axisY = Math.round(numberY - cap - space2 - space1);
    const rowsTop = cutY + space3;
    const rowHeight = (axisY - rowsTop) / COUNT;
    return {
      ...tokens,
      left,
      right,
      unit,
      cutX: Math.round(left + CUT * unit) + 0.5,
      cutY,
      rowsTop,
      axisY,
      numberY,
      slotY: BARS.map((_, slot) => rowsTop + (slot + 0.5) * rowHeight),
      barHeight: Math.max(Math.round(Math.min(rowHeight * 0.36, space5)), 4),
      numberX: NUMBERS.map((share) => Math.round(left + share * unit)),
      valueWidth: BARS.map(({ value }) => widthOf(value)),
      questionX: right + space5,
      markX: right + space5 + widthOf(`${QUESTION}  `),
      keyWidth: readoutKeyWidth(tokens, KEYS),
      dash: [space1, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { left, right, unit, cutX, slotY, barHeight, axisY } = state;
    const { tracking, cap, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: sorted, cut, with all labels
    const time = still ? BACK_AT : idle % ROUND;
    const back = still ? 0 : easeInOutCubic(clamp01((time - BACK_AT) / BACK));
    // Which move is under way, and how far.
    const moving = (time - LEAD) / MOVE;
    const move = Math.min(Math.max(Math.floor(moving), 0), MOVES - 1);
    const moved = still ? 1 : easeInOutCubic(clamp01(moving - move));
    // The line and the cut come after the sort, and go back with the bars.
    const drawn = still ? 1 : easeOutCubic(clamp01((time - DRAW_AT) / DRAW)) * (1 - back);
    const cut = still ? 1 : clamp01((time - DIM_AT) / DIM) * (1 - back);
    const breath = still ? 1 : 0.75 + 0.25 * Math.sin(idle * 2.2); // of the line

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;

    // Axis and its numbers.
    ctx.textAlign = 'center';
    for (let i = 0; i < NUMBERS.length; i++) {
      ctx.globalAlpha = shown * 0.4;
      ctx.fillStyle = colors.ink;
      ctx.fillRect(state.numberX[i], axisY, 1, space1);
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.dim;
      ctx.fillText(NUMBER_LABELS[i], state.numberX[i] + tracking / 2, state.numberY);
    }
    ctx.textAlign = 'left';
    ctx.globalAlpha = shown * 0.4;
    ctx.fillStyle = colors.ink;
    ctx.fillRect(left, axisY, right - left, 1);

    // The line at 5%, in the accent, drawn from the top. Its name above it.
    if (drawn > 0) {
      ctx.strokeStyle = ctx.fillStyle = colors.accent;
      ctx.lineWidth = 1;
      ctx.globalAlpha = shown * breath;
      ctx.setLineDash(state.dash);
      ctx.beginPath();
      ctx.moveTo(cutX, state.rowsTop);
      ctx.lineTo(cutX, lerp(state.rowsTop, axisY, drawn));
      ctx.stroke();
      ctx.setLineDash(state.solid);
      ctx.globalAlpha = shown * clamp01(drawn * 3);
      ctx.fillText(CUT_LABEL, cutX - 0.5, state.cutY);
    }

    for (let bar = 0; bar < COUNT; bar++) {
      const { label, share, value, tested } = BARS[bar];
      const sorted = lerp(slotY[SLOTS[move][bar]], slotY[SLOTS[move + 1][bar]], moved);
      const y = Math.round(lerp(sorted, slotY[START[bar]], back));
      const end = left + share * unit;
      // Before the cut all bars look the same; after it the tested ones are bright, Drama dim.
      const level = lerp(0.6, tested ? 1 : 0.25, cut);

      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = shown * level;
      ctx.fillRect(left, y - barHeight / 2, end - left, barHeight);
      ctx.globalAlpha = shown * (tested ? 1 : lerp(1, 0.6, cut));
      ctx.fillText(label, 0, y + cap / 2);
      // Its share at the end of the bar; right of the line for the bar that ends on it.
      const valueX = (tested ? end : Math.max(end, cutX)) + space2;
      ctx.fillStyle = colors.dim;
      ctx.fillText(value, valueX, y + cap / 2);
      if (!tested) {
        ctx.globalAlpha = shown * cut;
        ctx.fillText(BELOW, valueX + state.valueWidth[bar], y + cap / 2);
        continue;
      }

      // The question of the test, typed on: dim, its question mark bright.
      const typed = still ? 1 : clamp01((time - TYPE_AT - bar * TYPE_STEP) / TYPE) * (1 - back);
      const letters = Math.floor(typed * QUESTION.length);
      if (letters > 0) {
        ctx.globalAlpha = shown;
        ctx.fillText(TYPED[letters], state.questionX, y + cap / 2);
        if (typed >= 1) {
          ctx.fillStyle = colors.ink;
          ctx.fillText('?', state.markX, y + cap / 2);
        }
      }
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
