// Shape fitted to verified anchors; TODO replace with real per-zone shares from BA-Portfolio
import { clamp01, easeOutCubic, lerp } from '../lib/canvas/easing';
import { defineFigure } from '../lib/canvas/figure';

/*
 * Fig. 01 of Yellow Cap. Pickups fall into New York's 263 taxi zones, busiest zone on the left.
 * Yellow cabs pile up in a few zones; Uber and Lyft spread out. It never finishes: old pickups
 * fade at the bottom of each pile while new ones land on top, so the piles keep their shape.
 */

const ZONES = 263;

// Verified (BA-Portfolio Projects/nyc-taxi-trips, Oct 2025 – Sep 2026): [zones, share of pickups
// in that many of the busiest zones].
const YELLOW_ANCHORS = [[5, 0.1964], [17, 0.5], [36, 0.8], [ZONES, 1]] as const;
const APP_ANCHORS = [[5, 0.0717], [128, 0.8], [ZONES, 1]] as const;
const YELLOW_80 = 36;
const APP_80 = 128;

/** x between `low` and `high` where the rising function `f` crosses 0. */
function solve(f: (x: number) => number, low: number, high: number) {
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (f(middle) < 0) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/** `first + first * ratio + ...`, `count` terms. */
function sum(first: number, ratio: number, count: number) {
  let total = 0;
  for (let i = 0; i < count; i++, first *= ratio) total += first;
  return total;
}

/**
 * Share of each zone, falling from zone to zone, that adds up to every anchor exactly. Each
 * stretch between two anchors falls at a constant rate; the first two stretches share one rate.
 */
function fitShares(anchors: readonly (readonly [number, number])[]) {
  const shares = new Float64Array(ZONES);
  const [[n1, s1], [end2, c2]] = anchors;
  const n2 = end2 - n1;
  const ratio = solve((q) => sum(q ** n1, q, n2) / sum(1, q, n1) - (c2 - s1) / s1, 0.5, 1);
  let share = s1 / sum(1, ratio, n1);
  for (let zone = 0; zone < end2; zone++, share *= ratio) shares[zone] = share;

  for (let i = 2; i < anchors.length; i++) {
    const start = anchors[i - 1][0];
    const count = anchors[i][0] - start;
    const target = anchors[i][1] - anchors[i - 1][1];
    const last = shares[start - 1];
    const q = solve((x) => sum(last * x, x, count) - target, 0.5, 1);
    share = last * q;
    for (let zone = start; zone < start + count; zone++, share *= q) shares[zone] = share;
  }
  return shares;
}

const ROWS = [
  { label: 'YELLOW CAB', shares: fitShares(YELLOW_ANCHORS), bracket: YELLOW_80, value: '036' },
  { label: 'UBER / LYFT', shares: fitShares(APP_ANCHORS), bracket: APP_80, value: '128' },
];

const LIFE = 40; // s, a pickup stays in its pile
const FADE = 2; // s, at the end of its life
const FALL = 1.8; // s, from the top of a row to its baseline
const FADE_IN = 0.3; // s
const STREAK = 4; // px, a falling pickup
const FILL = 0.8; // the tallest pile, as a share of the room above the baseline
const MAX_DOTS = 1400; // per row
const REPEAT = 4; // the order of zones repeats after this many lifetimes

function readTokens() {
  const root = getComputedStyle(document.documentElement);
  const token = (name: string) => root.getPropertyValue(name).trim();
  const px = (name: string) => parseFloat(token(name)) * parseFloat(root.fontSize); // rem tokens
  const textSize = px('--text-label');
  return {
    font: `${token('--weight-regular')} ${textSize}px ${token('--font-label')}`,
    tracking: `${parseFloat(token('--tracking-figure')) * textSize}px`,
    textSize,
    space1: px('--space-1'),
    space2: px('--space-2'),
    space5: px('--space-5'),
  };
}

export default defineFigure({
  ariaLabel:
    'Pickups fall into the 263 taxi zones of New York, busiest zone on the left, in two rows. Yellow cab pickups pile up in a few zones on the left: 36 zones cover 80% of them. Uber and Lyft pickups spread wide and low: 128 zones cover 80%.',
  // No phases: the figure fades in and then runs without an end.
  durations: { enter: 600, build: 0, event: 0, settle: 0 },

  setup({ width, height, random }) {
    const tokens = readTokens();
    const { textSize, space2, space5 } = tokens;
    const pitch = width / ZONES;
    const size = pitch >= 3 ? 2 : 1; // px, a pickup at rest
    const top = textSize * 2 + space2 + space5; // below the readout
    const footer = space2 + textSize; // bracket and its number
    const room = Math.max((height - top - space5) / 2 - footer, 0);
    const pileRoom = Math.max(room - textSize - space2, 0) * FILL; // below the row label
    const topShare = ROWS[0].shares[0];
    const dots = Math.min(Math.round(pileRoom / (size + 1) / topShare), MAX_DOTS);
    const step = Math.min(Math.max(Math.floor(pileRoom / (dots * topShare)), size + 1), size + 3);
    const cycle = dots * REPEAT;

    return {
      ...tokens,
      width,
      size,
      step,
      dots,
      cycle,
      rate: dots / LIFE, // pickups per second, per row
      speed: room / FALL, // px per second
      x: Float32Array.from({ length: ZONES }, (_, zone) =>
        Math.round(zone * pitch + (pitch - size) / 2),
      ),
      heights: new Float32Array(ZONES), // scratch for one frame
      readout: { count: -1, text: '' },
      rows: ROWS.map(({ shares, bracket }, row) => {
        // Zone of every pickup, in the order they fall.
        const zones = new Uint16Array(cycle);
        for (let i = 0; i < cycle; i++) {
          let zone = 0;
          for (let left = random(); zone < ZONES - 1 && left > shares[zone]; zone++) {
            left -= shares[zone];
          }
          zones[i] = zone;
        }
        const rowTop = top + row * (room + footer + space5);
        return {
          zones,
          top: rowTop,
          base: Math.round(rowTop + room),
          bracketEnd: Math.round(bracket * pitch),
        };
      }),
    };
  },

  draw(ctx, state, { progress, elapsed, idle, colors }) {
    const { rows, x, heights, size, step, dots, cycle, rate, speed, readout } = state;
    const { textSize, space1, space2 } = state;
    const time = elapsed.enter / 1000 + idle; // s
    const shown = easeOutCubic(progress.enter);
    const still = progress.enter === 1 && idle === 0; // reduced motion: nothing in the air
    const capMiddle = textSize * 0.36; // from the baseline of the text to the middle of its capitals
    ctx.lineWidth = 1;
    ctx.font = state.font;
    ctx.letterSpacing = state.tracking;

    let count = dots * rows.length; // the piles are full from the start
    for (let r = 0; r < rows.length; r++) {
      const { zones, top, base, bracketEnd } = rows[r];
      const offset = r / rows.length; // the rows do not drop in step
      const newest = Math.floor(time * rate + offset);
      count += newest;

      // Baseline: one tick per zone. Where the zones are too narrow for ticks, a dotted line.
      const tick = size > 1 ? space1 - 1 : 1;
      ctx.globalAlpha = shown;
      ctx.fillStyle = colors.dim;
      for (let zone = 0; zone < ZONES; zone++) ctx.fillRect(x[zone], base, 1, tick);

      // Bracket under the zones that cover 80%.
      const bracketY = base + space2 + 0.5;
      ctx.strokeStyle = colors.dim;
      ctx.beginPath();
      ctx.moveTo(0.5, bracketY - space1);
      ctx.lineTo(0.5, bracketY);
      ctx.lineTo(bracketEnd - 0.5, bracketY);
      ctx.lineTo(bracketEnd - 0.5, bracketY - space1);
      ctx.stroke();
      ctx.fillStyle = colors.ink;
      ctx.fillText(ROWS[r].value, bracketEnd + space2, bracketY + capMiddle);
      ctx.fillStyle = colors.dim;
      ctx.fillText(ROWS[r].label, 0, top + textSize);

      // Pickups, oldest first, so that each one lands on those before it.
      heights.fill(0);
      const first = newest - dots + 1;
      let index = ((first % cycle) + cycle) % cycle;
      let accent = false;
      ctx.fillStyle = colors.ink;
      for (let i = first; i <= newest; i++, index = index + 1 === cycle ? 0 : index + 1) {
        const zone = zones[index];
        const age = time - (i - offset) / rate;
        const weight = clamp01((LIFE - age) / FADE); // a fading pickup lets its pile sink
        const below = heights[zone];
        heights[zone] = below + weight;
        const restY = base - 1 - size - below * step;
        const fallY = top + age * speed;

        if (fallY < restY) {
          if (still) continue;
          if (accent) ctx.fillStyle = colors.ink;
          accent = false;
          ctx.globalAlpha = shown * 0.35 * clamp01(age / FADE_IN);
          ctx.fillRect(x[zone], fallY - STREAK, 1, STREAK);
          continue;
        }
        // Accent: yellow cab pickups in the zones that cover 80%.
        const isAccent = r === 0 && zone < YELLOW_80;
        if (isAccent !== accent) ctx.fillStyle = isAccent ? colors.accent : colors.ink;
        accent = isAccent;
        ctx.globalAlpha = shown * weight * lerp(1, 0.35, age / LIFE);
        ctx.fillRect(x[zone], restY, size, size);
      }
    }

    // Readout: dim key, bright value.
    if (count !== readout.count) {
      readout.count = count;
      readout.text = String(count).replace(/\B(?=(\d{3})+$)/g, ',');
    }
    const secondRow = textSize * 2 + space2;
    const valueX = textSize * 10.5;
    ctx.globalAlpha = shown;
    ctx.fillStyle = colors.dim;
    ctx.fillText('PICKUPS', 0, textSize);
    ctx.fillText('ZONES FOR 80%', 0, secondRow);
    ctx.fillStyle = colors.ink;
    ctx.fillText(readout.text, valueX, textSize);
    ctx.fillText('036 / 128', valueX, secondRow);
  },
});
