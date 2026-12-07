import { hostCount, hostCumulativePct, hostMarks, hostsZeroRevenue } from '../data/airbnb';
import { clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 01 of Airbnb. Main verb: rank. 104 hosts, one dot each, come in scattered and slide into
 * rank order, largest estimated revenue at risk on the left. Above them the running total is drawn
 * as a line. Brackets mark the first 15 hosts (half), the first 35 (80%), and the last 27, who show
 * no estimated revenue. All of it stays; a rider keeps going along the line, host by host.
 */

const COUNT = hostCount;
const HALF = hostMarks.half.hosts;
const EIGHTY = hostMarks.eighty.hosts;
const TAIL_FROM = COUNT - hostsZeroRevenue; // index of the first host with no estimated revenue
const KEYS = ['HOSTS', 'SHARE'];
const VALUES = [`${String(EIGHTY).padStart(3, '0')} / ${COUNT}`, `${Math.round(hostMarks.eighty.pct)}%`];
const GUIDES = [0, 50, 80, 100];
const GUIDE_LABELS = GUIDES.map((share) => `${share}%`);
const BRACKETS = [
  { from: 0, to: HALF, label: 'HALF', level: 0, align: 'left' as const },
  { from: 0, to: EIGHTY, label: `${Math.round(hostMarks.eighty.pct)}%`, level: 1, align: 'left' as const },
  { from: TAIL_FROM, to: COUNT, label: `${hostsZeroRevenue} HOSTS · NO ESTIMATED REVENUE`, level: 0, align: 'right' as const },
];
const POSITIONS = [1, HALF, EIGHTY, COUNT]; // numbered under the dots
const POSITION_LABELS = POSITIONS.map(String);

// Once, s: all there within 2 s.
const LEAD = 0.1; // scattered
const STEP = 0.004; // from one dot to the next
const SLIDE = 0.7; // a dot, to its place
const SORTED_AT = LEAD + STEP * (COUNT - 1) + SLIDE;
const LINE = 0.5; // the line, left to right
const MARK = 0.3; // the brackets
const DONE = SORTED_AT + LINE + MARK;
const PASS = 6; // s, the rider from the first host to the last
const RIDER = 4; // px, radius

export default defineFigure({
  ariaLabel:
    '104 hosts with unregistered short-stay listings, ranked by estimated revenue at risk, and the running total above them as a line from 0% to 100%. The first 15 hosts hold half of it, the first 35 hold 80%. The last 27 hosts show no estimated revenue.',
  // The readout and the axis fade in. After that it runs in rounds, without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height, random }) {
    const tokens = readLabelTokens();
    const { textSize, cap, space1, space2, space3, space4, space5, widthOf } = tokens;
    const left = Math.ceil(widthOf('100%') + space3);
    const pitch = (width - left) / COUNT;
    const dot = Math.max(Math.min(pitch * 0.36, 3.5), 1.5); // px, radius
    const x = (index: number) => left + (index + 0.5) * pitch;

    // Bottom to top: two levels of brackets, the numbers of the positions, the dots, the plot.
    const level = cap + space2 + space2; // a bracket and its label
    const bracketY = height - level * 2;
    const numberY = bracketY - space2;
    const dotY = numberY - cap - space2 - dot;
    const base = Math.round(dotY - dot - space4) + 0.5; // 0%
    const top = Math.round(readoutHeight(tokens, KEYS.length) + space5) + 0.5; // 100%
    const y = (share: number) => lerp(base, top, share / 100);

    return {
      ...tokens,
      width,
      left,
      pitch,
      dot,
      dotY,
      base,
      top,
      bracketY,
      level,
      numberY,
      dotX: Float32Array.from({ length: COUNT }, (_, i) => x(i)),
      // Where each dot starts: anywhere in the plot. The same places on every load.
      startX: Float32Array.from({ length: COUNT }, () => left + random() * (width - left)),
      startY: Float32Array.from({ length: COUNT }, () => lerp(top + space2, dotY, random())),
      lineY: Float32Array.from(hostCumulativePct, y),
      guideY: GUIDES.map((share) => Math.round(y(share)) + 0.5),
      positionX: POSITIONS.map((position) => x(position - 1)),
      keyWidth: readoutKeyWidth(tokens, KEYS),
      textSize,
      dash: [space1, space1],
      solid: [] as number[],
    };
  },

  draw(ctx, state, { progress, idle, still, colors }) {
    const { width, left, pitch, dot, dotY, base, dotX, startX, startY, lineY, guideY } = state;
    const { tracking, cap, space1, space2 } = state;
    const shown = easeOutCubic(progress.enter);
    // `still`, with reduced motion: sorted, with the line and all brackets
    const time = idle;
    const back = 0;
    const kept = 1 - clamp01(back * 2);
    const drawn = (still ? 1 : clamp01((time - SORTED_AT) / LINE)) * COUNT; // dots the line has passed
    const marked = (still ? 1 : easeOutCubic(clamp01((time - SORTED_AT - LINE) / MARK))) * kept;

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;
    ctx.lineWidth = 1;

    // Share axis: guides and numbers.
    for (let i = 0; i < GUIDES.length; i++) {
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.grid;
      ctx.fillRect(left, guideY[i] - 0.5, width - left, 1);
      ctx.fillStyle = colors.dim;
      ctx.fillText(GUIDE_LABELS[i], 0, guideY[i] + cap / 2);
    }

    // The running total: from nothing, a straight line from host to host.
    if (drawn > 0) {
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.globalAlpha = shown * kept;
      ctx.beginPath();
      ctx.moveTo(left, base);
      const whole = Math.min(Math.floor(drawn), COUNT);
      for (let i = 0; i < whole; i++) ctx.lineTo(dotX[i], lineY[i]);
      if (whole < COUNT) {
        const part = drawn - whole;
        const fromX = whole ? dotX[whole - 1] : left;
        const fromY = whole ? lineY[whole - 1] : base;
        ctx.lineTo(lerp(fromX, dotX[whole], part), lerp(fromY, lineY[whole], part));
      }
      ctx.stroke();
      ctx.lineWidth = 1;
    }

    // Where the line reaches 80%: across from the axis, and down to host 35.
    if (marked > 0) {
      const markX = Math.round(dotX[EIGHTY - 1]) + 0.5;
      const markY = lineY[EIGHTY - 1];
      ctx.strokeStyle = colors.accent;
      ctx.globalAlpha = shown * marked;
      ctx.setLineDash(state.dash);
      ctx.beginPath();
      ctx.moveTo(left, Math.round(markY) + 0.5);
      ctx.lineTo(markX, Math.round(markY) + 0.5);
      ctx.lineTo(markX, dotY - dot - space1);
      ctx.stroke();
      ctx.setLineDash(state.solid);
    }

    // The hosts. In order: the first 35 in the accent, those without revenue the dimmest.
    for (let i = 0; i < COUNT; i++) {
      const sorted = still ? 1 : easeInOutCubic(clamp01((time - LEAD - i * STEP) / SLIDE)) * (1 - back);
      const x = lerp(startX[i], dotX[i], sorted);
      const y = lerp(startY[i], dotY, sorted);
      const level = i < EIGHTY ? 1 : i < TAIL_FROM ? 0.5 : 0.25;
      ctx.globalAlpha = shown * lerp(0.6, level, sorted);
      ctx.fillStyle = colors.ink;
      ctx.beginPath();
      ctx.arc(x, y, dot, 0, Math.PI * 2);
      ctx.fill();
      if (i < EIGHTY && sorted > 0.5) {
        ctx.globalAlpha = shown * (sorted * 2 - 1);
        ctx.fillStyle = colors.accent;
        ctx.fill();
      }
    }

    // Brackets under the dots, with the positions they run to.
    if (marked > 0) {
      ctx.globalAlpha = shown * marked;
      ctx.fillStyle = colors.dim;
      for (let i = 0; i < POSITIONS.length; i++) {
        // The first and the last stay inside the figure.
        ctx.textAlign = i === 0 ? 'left' : i === POSITIONS.length - 1 ? 'right' : 'center';
        const pull = i === 0 ? -state.dot : i === POSITIONS.length - 1 ? state.dot + tracking : tracking / 2;
        ctx.fillText(POSITION_LABELS[i], state.positionX[i] + pull, state.numberY);
      }
      for (const bracket of BRACKETS) {
        const fromX = Math.round(left + bracket.from * pitch) + 0.5;
        const toX = Math.round(left + bracket.to * pitch) - 0.5;
        const y = Math.round(state.bracketY + bracket.level * state.level) + 0.5;
        ctx.strokeStyle = colors.dim;
        ctx.beginPath();
        ctx.moveTo(fromX, y);
        ctx.lineTo(fromX, y + space1);
        ctx.lineTo(toX, y + space1);
        ctx.lineTo(toX, y);
        ctx.stroke();
        ctx.fillStyle = colors.ink;
        ctx.textAlign = bracket.align;
        ctx.fillText(
          bracket.label,
          bracket.align === 'left' ? fromX : toX + tracking,
          y + space1 + space2 + cap,
        );
      }
      ctx.textAlign = 'left';
    }

    // The rider: along the line, pass after pass. The host it is over stands out.
    if (!still && time >= DONE) {
      const passed = ((time - DONE) % PASS) / PASS;
      const at = passed * COUNT; // hosts behind it
      const host = Math.min(Math.floor(at), COUNT - 1);
      const part = at - host;
      const x = lerp(host ? dotX[host - 1] : left, dotX[host], part);
      const y = lerp(host ? lineY[host - 1] : base, lineY[host], part);
      ctx.globalAlpha = shown * clamp01(passed * PASS * 3) * clamp01((1 - passed) * PASS * 3);
      ctx.fillStyle = ctx.strokeStyle = host < EIGHTY ? colors.accent : colors.ink;
      ctx.beginPath();
      ctx.arc(x, y, RIDER, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(dotX[host], dotY, dot + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
