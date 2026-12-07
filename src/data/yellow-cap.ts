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
 * `fromAirport`: share of rides (%) from the airport that end in its five most common
 * destinations. `topPickups`: share of all pickups of the fleet in its five busiest pickup zones,
 * what the analysis compares it with. `difference`: in percentage points.
 * Source: outputs/q2/q2_airport_top5_vs_overall.csv.
 */
export const AIRPORT_TOP_FIVE = [
  { fleet: APPS, airport: 'LaGuardia', fromAirport: 15.72, topPickups: 7.17, difference: 8.55 },
  { fleet: APPS, airport: 'JFK', fromAirport: 11.71, topPickups: 7.17, difference: 4.54 },
  { fleet: YELLOW_CAB, airport: 'LaGuardia', fromAirport: 18.58, topPickups: 19.64, difference: -1.06 },
  { fleet: YELLOW_CAB, airport: 'JFK', fromAirport: 16.22, topPickups: 19.64, difference: -3.42 },
] as const;

/**
 * Share of rides (%) that are late at night, 10 p.m. to 5 a.m., on weekdays and on weekends, by
 * month. 11 weekday holidays are left out.
 * Source: outputs/q3/q3_monthly_decision_primary.csv.
 */
export const LATE_NIGHT_SHARE = [
  { month: '2025-10', yellowCab: { weekday: 14.6, weekend: 27.0 }, apps: { weekday: 17.6, weekend: 27.6 } },
  { month: '2025-11', yellowCab: { weekday: 14.0, weekend: 26.3 }, apps: { weekday: 17.4, weekend: 28.5 } },
  { month: '2025-12', yellowCab: { weekday: 15.5, weekend: 25.6 }, apps: { weekday: 17.8, weekend: 26.9 } },
  { month: '2026-01', yellowCab: { weekday: 13.0, weekend: 26.5 }, apps: { weekday: 16.2, weekend: 26.5 } },
  { month: '2026-02', yellowCab: { weekday: 13.1, weekend: 28.3 }, apps: { weekday: 16.5, weekend: 26.3 } },
  { month: '2026-03', yellowCab: { weekday: 13.3, weekend: 29.3 }, apps: { weekday: 16.8, weekend: 27.3 } },
  { month: '2026-04', yellowCab: { weekday: 14.0, weekend: 26.6 }, apps: { weekday: 17.7, weekend: 26.8 } },
  { month: '2026-05', yellowCab: { weekday: 14.6, weekend: 26.1 }, apps: { weekday: 18.0, weekend: 27.2 } },
  { month: '2026-06', yellowCab: { weekday: 15.9, weekend: 28.3 }, apps: { weekday: 18.5, weekend: 28.3 } },
  { month: '2026-07', yellowCab: { weekday: 15.5, weekend: 28.5 }, apps: { weekday: 18.3, weekend: 28.5 } },
  { month: '2026-08', yellowCab: { weekday: 15.0, weekend: 28.8 }, apps: { weekday: 17.7, weekend: 28.1 } },
  { month: '2026-09', yellowCab: { weekday: 15.7, weekend: 28.4 }, apps: { weekday: 17.4, weekend: 27.2 } },
] as const;

/** The month with the smallest yellow cab gap between weekend and weekday, in points. */
export const SMALLEST_LATE_NIGHT_GAP = { month: '2025-12', points: 10.08 } as const;

/**
 * The gap between the weekend and the weekday share of late-night rides, in points, over the
 * twelve months together.
 * Source: outputs/q3/q3_pooled_regression.csv (yellow cab: line 2, Uber / Lyft: line 7).
 */
export const LATE_NIGHT_GAP = { yellowCab: 13.12, apps: 10.16 } as const;

/**
 * Rides that start or end in the toll zone, Manhattan below 60th Street, and all valid rides,
 * January to September of the year before the toll (it started in January 2025) and of the year after.
 * `share` is the share of rides in the zone, %.
 * Source: q4_share_results.csv.
 */
export const TOLL_ZONE_RIDES = [
  { fleet: YELLOW_CAB, year: 2024, inZone: 21_879_062, all: 29_706_150, share: 73.65 },
  { fleet: YELLOW_CAB, year: 2026, inZone: 23_901_494, all: 33_351_811, share: 71.66 },
  { fleet: APPS, year: 2024, inZone: 59_413_766, all: 171_045_361, share: 34.74 },
  { fleet: APPS, year: 2026, inZone: 55_057_545, all: 180_655_562, share: 30.48 },
] as const;

/**
 * Validation of the analysis: checks run by a separate checker and how many fell outside
 * tolerance; main objections of the critic and what became of them. As in the copy of section 007.
 */
export const VALIDATION = {
  checks: 775,
  outsideTolerance: 0,
  objections: 8,
  accepted: 7,
  partlyAccepted: 1,
} as const;
