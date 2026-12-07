import { countries, countryShare, otherCountries, totalSales } from '../data/online-retail';
import { easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';
import { drawReadout, readLabelTokens, readoutHeight, readoutKeyWidth } from '../lib/canvas/label';

/*
 * Fig. 06 of Online Retail. Main verb: arc. Sales travel as dots on arcs from the countries on the
 * left to one point on the right. The United Kingdom sends a thick stream; the next four
 * countries a trickle, and so do the 31 small ones together.
 */

const HOME = countryShare[0];
const NAMED = countryShare.map(({ country, share }) => ({ label: `${country.toUpperCase()} ${share}%`, share }));
// What is left for the 31 other countries. Sets how many dots they send; never shown as a number.
const REST = 100 - countryShare.reduce((sum, { share }) => sum + share, 0);
const SOURCES = [...NAMED, { label: '', share: REST }];
const DOTS = 250;
// Dots per source: its share of the 250, at least two.
const PER_SOURCE = SOURCES.map(({ share }) => Math.max(Math.round((DOTS * share) / 100), 2));
const SENT = PER_SOURCE.reduce((sum, count) => sum + count, 0);
const KEYS = ['UK', 'OTHER COUNTRIES'];
const VALUES = [`${HOME.share}%`, String(countries.clean - 1)]; // 36 countries, one of them the UK
const SINK = ['SALES', `£${totalSales.toLocaleString('en-US')}`];
// Height of each source in the plot, top to bottom; the small countries last.
const PLACES = [0.2, 0.46, 0.58, 0.7, 0.82, 0.96];

const TRAVEL = 4; // s, from a country to the sink
const DOT = 1.6; // px, radius
const STILL_EVERY = 9; // with reduced motion: one dot in nine

export default defineFigure({
  ariaLabel:
    'Sales of £10,354,889 arrive at one point from the countries of the customers. The United Kingdom sends 84.4%, a thick stream. The Netherlands 2.76%, Ireland 2.69%, Germany 2.19% and France 2.01% send a trickle, and so does a group of 31 smaller countries. 35 countries besides the United Kingdom.',
  // The figure fades in and then runs without an end.
  durations: { enter: 500, build: 0, event: 0, settle: 0 },

  setup({ width, height, random }) {
    const tokens = readLabelTokens();
    const { cap, space2, space3, space4, space5, widthOf } = tokens;
    const top = readoutHeight(tokens, KEYS.length) + space5;
    const plot = height - top;
    const nodeX = space3;
    const sinkX = width - space4;
    const sinkY = top + plot * 0.5;
    const stream = Math.min(plot * 0.04, space4); // px, half the width of the UK stream
    const sourceY = PLACES.map((place) => top + plot * place);
    // The 31 small countries: a patch of tiny nodes. Their places are for the eye only.
    const small = Array.from({ length: otherCountries }, () => ({
      x: nodeX + (random() - 0.5) * space5 * 1.6,
      y: sourceY[SOURCES.length - 1] + (random() - 0.5) * space4 * 1.4,
    }));

    // Every dot: its source, where it leaves, how far to the side of the arc it travels, and
    // when. The same on every load.
    const source = new Uint8Array(SENT);
    const fromX = new Float32Array(SENT);
    const fromY = new Float32Array(SENT);
    const side = new Float32Array(SENT);
    const phase = new Float32Array(SENT);
    let index = 0;
    for (let s = 0; s < SOURCES.length; s++) {
      for (let i = 0; i < PER_SOURCE[s]; i++, index++) {
        const node = s === SOURCES.length - 1 ? small[Math.floor(random() * small.length)] : null;
        source[index] = s;
        fromX[index] = node ? node.x : nodeX;
        fromY[index] = node ? node.y : sourceY[s];
        side[index] = s === 0 ? (random() * 2 - 1) * stream : 0;
        phase[index] = (i + random() * 0.6) / PER_SOURCE[s];
      }
    }
    return {
      ...tokens,
      width,
      nodeX,
      sinkX,
      sinkY,
      sourceY,
      small,
      stream,
      source,
      fromX,
      fromY,
      side,
      phase,
      sinkWidth: widthOf(SINK[1]),
      sinkKeyWidth: widthOf(SINK[0]) + space3,
      labelY: sourceY.map((y, s) => y - (s ? space2 + 3 : stream + space2)),
      keyWidth: readoutKeyWidth(tokens, KEYS),
      capHeight: cap,
    };
  },

  draw(ctx, state, { progress, elapsed, idle, still, colors }) {
    const { nodeX, sinkX, sinkY, sourceY, small, source, fromX, fromY, side, phase } = state;
    const { tracking, space3 } = state;
    const shown = easeOutCubic(progress.enter);
    const time = elapsed.enter / 1000 + idle; // s
    const bend = (sinkX - nodeX) * 0.5; // how far the arcs run level at both ends

    ctx.font = state.font;
    ctx.letterSpacing = `${tracking}px`;

    // The arcs. `still`, with reduced motion: as wide as the share of the country.
    for (let s = 0; s < SOURCES.length; s++) {
      // Moving, the UK has a faint band under its stream instead.
      ctx.globalAlpha = shown * (s ? 0.5 : still ? 0.85 : 0.16);
      ctx.strokeStyle = s ? colors.dim : colors.accent;
      ctx.lineWidth = Math.max((SOURCES[s].share / 100) * state.stream * 2, 1);
      ctx.beginPath();
      ctx.moveTo(nodeX, sourceY[s]);
      ctx.bezierCurveTo(nodeX + bend, sourceY[s], sinkX - bend, sinkY, sinkX, sinkY);
      ctx.stroke();
    }
    ctx.lineWidth = 1;

    // The dots, on their way: first the trickles, then the stream of the UK in the accent.
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i < source.length; i++) {
        if ((source[i] === 0) !== (pass === 1)) continue;
        if (still && i % STILL_EVERY) continue;
        const along = (time / TRAVEL + phase[i]) % 1;
        const rest = 1 - along;
        // A point on the arc of the dot; its way to the side closes toward the sink.
        const x =
          rest * rest * rest * fromX[i] +
          3 * rest * rest * along * (fromX[i] + bend) +
          3 * rest * along * along * (sinkX - bend) +
          along * along * along * sinkX;
        const curve = along * along * (3 - 2 * along);
        const y = lerp(fromY[i], sinkY, curve) + side[i] * Math.sin(Math.PI * Math.min(along * 4, 1) * 0.5) * rest;
        ctx.moveTo(x + DOT, y);
        ctx.arc(x, y, DOT, 0, Math.PI * 2);
      }
      ctx.globalAlpha = shown * (pass ? 0.9 : 0.8);
      ctx.fillStyle = pass ? colors.accent : colors.ink;
      ctx.fill();
    }

    // The countries, with their share; the small ones without a name.
    for (let s = 0; s < NAMED.length; s++) {
      ctx.globalAlpha = shown;
      ctx.fillStyle = s ? colors.ink : colors.accent;
      ctx.beginPath();
      ctx.arc(nodeX, sourceY[s], s ? 3 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors.ink;
      ctx.fillText(NAMED[s].label, 0, state.labelY[s]);
    }
    ctx.globalAlpha = shown * 0.7;
    ctx.fillStyle = colors.ink;
    ctx.beginPath();
    for (const node of small) {
      ctx.moveTo(node.x + 1.5, node.y);
      ctx.arc(node.x, node.y, 1.5, 0, Math.PI * 2);
    }
    ctx.fill();

    // Where all of it arrives.
    ctx.globalAlpha = shown;
    ctx.strokeStyle = colors.ink;
    ctx.beginPath();
    ctx.arc(sinkX, sinkY, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = colors.ink;
    ctx.beginPath();
    ctx.arc(sinkX, sinkY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    const labelY = sinkY + state.stream + space3 * 2 + state.capHeight;
    ctx.fillText(SINK[1], state.width - state.sinkWidth, labelY);
    ctx.fillStyle = colors.dim;
    ctx.fillText(SINK[0], state.width - state.sinkWidth - state.sinkKeyWidth, labelY);

    drawReadout(ctx, state, colors, shown, KEYS, VALUES, state.keyWidth);
  },
});
