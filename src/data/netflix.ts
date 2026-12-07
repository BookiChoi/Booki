// Verified data for the Netflix project page.
// Source: BA-Portfolio main 69b1905, Projects/netflix-engagement/ (read-only checks 2026-12-07).
// Units: share = % of labelled viewing hours; shift = percentage points ("points" in copy).
// Half-years: H1 = Jan–Jun, H2 = Jul–Dec. Period H1 2023 – H1 2026.

export const halves = ['H1 2023', 'H2 2023', 'H1 2024', 'H2 2024', 'H1 2025', 'H2 2025', 'H1 2026'] as const;

export const transitions = [
  'H1 23→H2 23',
  'H2 23→H1 24',
  'H1 24→H2 24',
  'H2 24→H1 25',
  'H1 25→H2 25',
  'H2 25→H1 26',
] as const;

// Order = largest mean share first. mean: genre_results.csv mean_share_pct.
export const genres = [
  'Crime & Thriller',
  'Comedy & Romance',
  'Animation',
  'Sci-Fi & Fantasy',
  'Action & Adventure',
  'Documentary & Reality',
  'Kids & Family',
] as const;
export type Genre = (typeof genres)[number];

export const meanShare: Record<Genre, number> = {
  'Crime & Thriller': 30.94,
  'Comedy & Romance': 20.65,
  Animation: 13.54,
  'Sci-Fi & Fantasy': 9.56,
  'Action & Adventure': 8.45,
  'Documentary & Reality': 6.21,
  'Kids & Family': 5.78,
};
// Drama mean 4.88% (below the 5% cut, excluded; including it gives the same result). 06_validation.md
export const dramaMeanShare = 4.88;

// outputs/q1/chart1_share_lines.csv (genre, half, share_pct). Columns = halves.
// The 7 rows do not sum to 100: Drama is left out of chart1.
export const shareByHalf: Record<Genre, number[]> = {
  'Crime & Thriller': [31.51517651708614, 28.72828792465523, 28.792748762259794, 31.48425862051728, 33.264767861285016, 31.05214026566437, 31.7227620132712],
  'Comedy & Romance': [19.396851716066255, 22.15916582576522, 21.961465403031607, 20.26633874208932, 21.26908306772395, 19.44354816860057, 20.065353564495386],
  Animation: [13.031351095272251, 14.434846955936765, 14.141388455895255, 13.120607260330123, 13.277973669385966, 13.456370797116262, 13.32290968836643],
  'Sci-Fi & Fantasy': [8.802499677293577, 9.287722838883283, 8.69100867880292, 9.259245373564081, 8.251543643600277, 13.109204164521762, 9.510862921326337],
  'Action & Adventure': [9.504336242792336, 8.202219979818365, 9.116938795749345, 8.612769063115483, 8.02866494925705, 7.281262854032379, 8.387774262480256],
  'Documentary & Reality': [6.733984778902851, 6.71389169189371, 6.592381063782717, 5.976750347420094, 5.707584625788391, 5.744074521983936, 5.970572558837768],
  'Kids & Family': [6.39504322935311, 6.547191389169189, 5.568368776652418, 5.712061225918039, 5.330188158219327, 5.509222883687479, 5.377182730815685],
};

// outputs/q1/chart2_shift_bars.csv (genre, transition, shift_pp). Columns = transitions.
export const shiftByTransition: Record<Genre, number[]> = {
  'Crime & Thriller': [-2.786888592430909, 0.06446083760456389, 2.6915098582574863, 1.780509240767735, -2.2126275956206456, 0.6706217476068304],
  'Comedy & Romance': [2.7623141096989663, -0.19770042273361454, -1.695126660942286, 1.0027443256346302, -1.8255348991233795, 0.621805395894814],
  Animation: [1.4034958606645134, -0.29345850004150975, -1.0207811955651316, 0.1573664090558431, 0.17839712773029603, -0.13346110874983275],
  'Sci-Fi & Fantasy': [0.48522316158970646, -0.5967141600803636, 0.5682366947611612, -1.007701729963804, 4.857660520921485, -3.5983412431954243],
  'Action & Adventure': [-1.3021162629739713, 0.9147188159309803, -0.5041697326338621, -0.584104113858432, -0.7474020952246718, 1.1065114084478775],
  'Documentary & Reality': [-0.020093087009141364, -0.12151062811099234, -0.6156307163626238, -0.26916572163170294, 0.03648989619554577, 0.2264980368538314],
  'Kids & Family': [0.152148159816079, -0.9788226125167707, 0.14369244926562086, -0.3818730676987121, 0.1790347254681519, -0.13204015287179427],
};

// The rule (workflow/04_analysis_plan.md:69-70, pipeline/analyze.py:48-55):
// a genre passes if all 6 moves, sign-flipped to the seasonal direction (up one half, down the next, or the reverse),
// are >= THRESHOLD. margin = the smallest of those 6 (not minus 2).
export const threshold = 2.0;
export const passed = { at1_5: 0, at2_0: 0, at3_0: 0, of: 7 }; // genre_results.csv pass_theta_*

// Sci-Fi & Fantasy: closest genre. genre_results.csv row :5.
export const scifi = {
  marginAll: 0.48522316158970646, // margin_c1, all labelled titles (fails: < 2)
  marginWithoutTop10: -0.5357811419115279, // margin_c2, top 10 titles of each half-year removed
  meanAlignedShift: 1.85, // mean_aligned_shift_pp
  meanAlignedRange: [0.33, 3.46] as const, // mean_aligned_ci_lo/hi ("likely range" in copy)
  jumpH2_2025: 4.857660520921485, // chart2, H1 25→H2 25
  coincidesWith: ['Stranger Things', 'Wednesday'] as const, // workflow/07_insights.md:26 (coincides, one observation)
  // outputs/q1/shares_all_variants.csv, Sci-Fi & Fantasy. Columns = halves.
  shareAll: [8.802499677293577, 9.287722838883283, 8.69100867880292, 9.259245373564081, 8.251543643600277, 13.109204164521762, 9.510862921326337], // c1
  shareWithoutTop10: [9.715455692428357, 10.303257352326595, 9.579989040389389, 9.044207898477861, 9.039901255284134, 8.601801342579842, 7.661280001077782], // c2
};

// Shuffle test, check 1 only: results.json permutation_check1_only, chart4a_perm_null_check1.csv.
export const shuffle = { orders: 5040, p: 0.138, passAt2: 0, passAt1_5: 24, passAt1_5Pct: 0.48 };
// all-checks p = 0.039 is NOT used: observed margin is negative (07_insights.md:15).

// Data (data_manifest.json, outputs/q1/clean_log.json, match_rate.csv, 05_analysis.md:29-30).
export const data = {
  rows: 115956,
  rowsByHalf: [18214, 15994, 16161, 15563, 16182, 16470, 17372], // columns = halves
  scopeKeys: 4398, // titles making up 80% of hours
  matched: 4146,
  matchedPct: 94.27,
  labelledHoursPct: [80.4, 85.6] as const, // range across half-years
  otherGroupThanImdbFirstPct: 57.0,
};

// Recommendation (workflow/09:10, :38). Scorecard recorded 2026-11-12.
export const scorecard = { baseline: 'H1 2026', baselineStatus: 'PROVISIONAL', bandPoints: 2, recorded: '2026-11-12', status: 'PENDING' };
