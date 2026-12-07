/*
 * Numbers behind the Yellow Cap figures. All verified against BA-Portfolio Projects/nyc-taxi-trips
 * (main 69b1905), Oct 2025 – Sep 2026. Figures take their numbers from here and add none.
 */

export const ZONES = 263;

/**
 * Cumulative share of pickups (%) in the busiest `rank` zones: [rank, yellow cab, Uber / Lyft].
 * Source: outputs/q1/q1_cumulative_share.csv. Between two rows the share rises in a straight line.
 * TODO: replace with the full 263-row CSV if exported
 */
export const CUMULATIVE_SHARE = [
  [0, 0, 0],
  [1, 4.47, 1.95],
  [2, 8.58, 3.54],
  [3, 12.58, 4.85],
  [4, 16.57, 6.03],
  [5, 19.64, 7.17],
  [6, 22.68, 8.3],
  [7, 25.59, 9.43],
  [8, 28.47, 10.55],
  [9, 31.09, 11.59],
  [10, 33.69, 12.61],
  [17, 50.95, 19.47],
  [20, 57.12, 22.2],
  [36, 80.72, 35.08],
  [50, 90.24, 44.59],
  [60, 93.07, 50.49],
  [100, 97.56, 70.14],
  [128, 98.62, 80.17],
  [150, 99.12, 86.43],
  [200, 99.83, 96.56],
  [ZONES, 100, 100],
] as const;

/** Column of a fleet in `CUMULATIVE_SHARE`. */
export const YELLOW_CAB = 1;
export const APPS = 2;
export type Fleet = typeof YELLOW_CAB | typeof APPS;

/** Zones it takes to cover 80% of pickups. */
export const ZONES_FOR_80 = { [YELLOW_CAB]: 36, [APPS]: 128 } as const;

/**
 * Share of rides (%) that end in the five most common destinations: from the airport, for the
 * fleet as a whole ("usual"), and the difference in percentage points.
 * Source: outputs/q2/q2_airport_top5_vs_overall.csv.
 */
export const AIRPORT_TOP_FIVE = [
  { fleet: APPS, airport: 'LaGuardia', fromAirport: 15.72, usual: 7.17, difference: 8.55 },
  { fleet: APPS, airport: 'JFK', fromAirport: 11.71, usual: 7.17, difference: 4.54 },
  { fleet: YELLOW_CAB, airport: 'LaGuardia', fromAirport: 18.58, usual: 19.64, difference: -1.06 },
  { fleet: YELLOW_CAB, airport: 'JFK', fromAirport: 16.22, usual: 19.64, difference: -3.42 },
] as const;
