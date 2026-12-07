// Verified data for the Airbnb NYC project page.
// Source: BA-Portfolio main 69b1905, Projects/airbnb-nyc-business-analytics/ (read-only checks 2026-12-07).
// Data: Inside Airbnb, New York City (CC BY 4.0), collected 2026-06-14 – 06-23. Cells = notebooks/airbnb_business_eda.ipynb.
// Revenue = estimated_revenue_l365d (an estimate for the last 365 days), not real bookings.

export const listings = 30259; // cell 5
export const totalRevenue = 389298622; // cell 31; listings with an estimate only (8,744 NULL excluded)

// outputs/q1_segment_revenue.csv (borough, room_type, revenue_share_pct), all 18 rows, largest first.
export const segments: { borough: string; room: string; share: number }[] = [
  { borough: 'Manhattan', room: 'Entire home/apt', share: 39.0 },
  { borough: 'Brooklyn', room: 'Entire home/apt', share: 19.28 },
  { borough: 'Brooklyn', room: 'Private room', share: 13.25 },
  { borough: 'Manhattan', room: 'Private room', share: 12.69 },
  { borough: 'Queens', room: 'Private room', share: 6.57 },
  { borough: 'Queens', room: 'Entire home/apt', share: 5.09 },
  { borough: 'Bronx', room: 'Private room', share: 0.91 },
  { borough: 'Bronx', room: 'Entire home/apt', share: 0.79 },
  { borough: 'Manhattan', room: 'Hotel room', share: 0.67 },
  { borough: 'Staten Island', room: 'Private room', share: 0.43 },
  { borough: 'Manhattan', room: 'Shared room', share: 0.41 },
  { borough: 'Brooklyn', room: 'Shared room', share: 0.3 },
  { borough: 'Staten Island', room: 'Entire home/apt', share: 0.25 },
  { borough: 'Queens', room: 'Shared room', share: 0.18 },
  { borough: 'Queens', room: 'Hotel room', share: 0.13 },
  { borough: 'Brooklyn', room: 'Hotel room', share: 0.02 },
  { borough: 'Staten Island', room: 'Shared room', share: 0.01 },
  { borough: 'Bronx', room: 'Shared room', share: 0.0 },
];
export const top4Share = 84.2; // cell 33 (39.0 + 19.28 + 13.25 + 12.69 = 84.22)

// outputs/q1_superhost_effect.csv. Write "difference", never "effect" (bookings may cause the badge). All p < 0.001.
// ratio = lift_x as stated (cell 37); means are exact CSV values (dollars, estimated yearly revenue per listing).
export const superhost: { borough: string; room: string; superhostMean: number; regularMean: number; ratio: number }[] = [
  { borough: 'Brooklyn', room: 'Private room', superhostMean: 32027.872410936205, regularMean: 5319.8368237347295, ratio: 6.0 },
  { borough: 'Brooklyn', room: 'Entire home/apt', superhostMean: 40326.75537190083, regularMean: 11070.535834738617, ratio: 3.6 },
  { borough: 'Manhattan', room: 'Entire home/apt', superhostMean: 48831.5354767184, regularMean: 14708.960313797877, ratio: 3.3 },
  { borough: 'Manhattan', room: 'Private room', superhostMean: 29009.647348951912, regularMean: 10456.994866529774, ratio: 2.8 },
];

// outputs/q2_borough_review_trend.csv: reviews per year (stand-in for demand).
export const reviewYears = [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
export const reviews = {
  Manhattan: [180, 624, 1418, 2571, 4753, 9295, 13863, 17359, 23179, 29197, 11902, 27066, 40607, 49682, 46313, 55718],
  Brooklyn: [210, 854, 1430, 2557, 5036, 9772, 16993, 23984, 32957, 42636, 15908, 32454, 55874, 59663, 42473, 48075],
};
// outputs/q2_growth_rates.csv. Rates exclude 2020 and partial 2026. Manhattan-vs-Brooklyn gap NOT tested.
export const growth = {
  pre: { period: '2010–2019', Brooklyn: 76.6, Manhattan: 71.9 },
  post: { period: '2021–2025', Manhattan: 17.1, ManhattanP: 0.041, Brooklyn: 5.2, BrooklynP: 0.583 },
  drop2020: { Manhattan: -59.2, Brooklyn: -62.7 }, // cell 47
  manhattanLead: { 2024: 3840, 2025: 7643 }, // cell 56 (= Manhattan − Brooklyn above)
};

// Q3 registration. Short-stay = minimum_nights < 30. "No registration number" = license field empty in Inside Airbnb,
// NOT checked against the city's register. Revenue NULL counted as $0 here (72 of the 367).
export const registration = {
  shortStay: 5540, // 18.3% of listings, cell 63
  shortStayPct: 18.3,
  noNumber: 367, // 6.6% of short-stay, cell 70
  noNumberPct: 6.6,
  atRisk: 7016427, // ~$7.0M, 2.6% of short-stay revenue
  atRiskPctOfShortStay: 2.6,
  noEstimate: 72,
  byBorough: { Manhattan: 85.8, Brooklyn: 6.8, Queens: 5.2, Bronx: 2.2 }, // % of the 367; Manhattan = 315
  manhattanCount: 315,
};

// Q4 hosts. outputs/q4_host_cumulative_share.csv (position 1–104, cumulative_pct). Index i = position i+1.
export const hostCount = 104;
export const hostsZeroRevenue = 27; // cell 82
export const hostCumulativePct: number[] = [
  6.72, 12.29, 16.97, 21.21, 25.17, 28.77, 32.31, 35.6, 38.02, 40.42, 42.82, 45.13, 47.22,
  49.3, 51.27, 53.13, 54.98, 56.81, 58.63, 60.44, 62.13, 63.79, 65.43, 67.02, 68.43, 69.8,
  71.08, 72.32, 73.49, 74.65, 75.81, 76.96, 78.11, 79.19, 80.19, 81.19, 82.08, 82.96, 83.75,
  84.53, 85.29, 86.02, 86.73, 87.42, 88.09, 88.76, 89.39, 90.02, 90.65, 91.23, 91.81, 92.39,
  92.94, 93.5, 94.05, 94.58, 95.1, 95.58, 96.05, 96.46, 96.86, 97.22, 97.57, 97.92, 98.23,
  98.49, 98.75, 98.93, 99.11, 99.27, 99.43, 99.59, 99.72, 99.82, 99.89, 99.95, 100.0, 100.0,
  100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0,
  100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0,
];
export const hostMarks = { half: { hosts: 15, pct: 51.27 }, eighty: { hosts: 35, pct: 80.19 } };

// Limits: 32.2% of all listings have estimated revenue above $0 (outputs/q1_segment_revenue.csv, listing_count ×
// active_rate; cell 84 says "~30–45%": 45.3% is the same count over the listings with an estimate); 28.9% no estimate; 54.7% of the rest $0;
// past occupancy estimate vs future calendar r = -0.108 (cell 27).
export const limits = { describedPct: 32.2, noEstimatePct: 28.9, zeroOfRestPct: 54.7, calendarR: -0.108 };
