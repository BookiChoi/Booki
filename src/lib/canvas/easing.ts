export const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);

export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/** Entering and drawing. */
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

/** Moves between two states. */
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Progress of item `index` when each item takes `duration` ms and starts `step` ms after the one before. */
export const stagger = (elapsed: number, index: number, duration: number, step: number) =>
  clamp01((elapsed - index * step) / duration);
