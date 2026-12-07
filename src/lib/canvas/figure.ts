/** The phases that run once per entry, in order. After them the figure idles. */
export const PHASES = ['enter', 'build', 'event', 'settle'] as const;
export type Phase = (typeof PHASES)[number];

export interface FigureSetup {
  /** CSS px. The runtime takes care of the pixel ratio. */
  width: number;
  height: number;
  /** Narrow window: use about half the particles. */
  compact: boolean;
  /** 0 to 1. The same sequence on every setup, so a resize does not reshuffle the figure. */
  random: () => number;
}

/** From the CSS tokens. */
export interface FigureColors {
  ink: string;
  dim: string;
  grid: string;
  accent: string;
}

/** One moment of the figure. The runtime reuses the object, so do not keep it. */
export interface FigureFrame {
  /** 0 before the phase, 0 to 1 during it, 1 after it. Linear: apply an easing. */
  progress: Record<Phase, number>;
  /** ms since the phase started, from 0 to its duration. For `stagger`. */
  elapsed: Record<Phase, number>;
  /** Seconds since the figure settled. 0 until then, and always 0 with reduced motion. */
  idle: number;
  /**
   * Reduced motion: this frame is the one settled picture, and no loop follows. A figure that
   * runs in rounds draws its finished state here. Do not guess it from `idle`: a playing figure
   * also has a frame with all phases done and `idle` still 0.
   */
  still: boolean;
  colors: FigureColors;
  /** Seconds since the frame before. 0 for a redraw: a resize, the still. */
  step: number;
  /**
   * The mouse pointer, in CSS px from the top left corner of the figure. Only for a figure with
   * `pointer: true`. Not `active` without a mouse (touch), and with reduced motion.
   */
  pointer: { x: number; y: number; active: boolean };
}

export interface Figure<State = unknown> {
  /** What the figure shows, for screen readers. */
  ariaLabel: string;
  /** ms */
  durations: Record<Phase, number>;
  /** The figure reacts to the pointer: the runtime fills in `frame.pointer`. */
  pointer?: boolean;
  /** Positions and other values that depend on the size. Runs again on every resize. */
  setup(setup: FigureSetup): State;
  /**
   * Draws one frame on a cleared canvas. The picture may depend only on `state` and `frame`, not on
   * earlier frames: the runtime also calls it for a resize and for the still with reduced motion.
   * The one exception is what the pointer has set in motion: a figure keeps that in its `state`.
   */
  draw(ctx: CanvasRenderingContext2D, state: State, frame: FigureFrame): void;
}

/**
 * A figure is the default export of one file in `src/figures/`. The file also runs at build time
 * (for `ariaLabel`), so `window` and `document` are off limits outside `setup` and `draw`.
 */
export function defineFigure<State>(figure: Figure<State>): Figure {
  return figure as Figure;
}
