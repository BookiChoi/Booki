import type { Snippet } from '../../lib/snippet';

// Copied line by line from BookiChoi/BA-Portfolio at the commit in src/lib/snippet.ts. Never edit
// the code. Between two parts, the page shows a "..." comment. Keys: the `figure` of the section.
const snippets: Record<string, Snippet> = {
  // 001
  'short-list': {
    about: 'Sorts zones from busiest to quietest and counts how many it takes to reach 50% and 80% of pickups.',
    file: 'Projects/nyc-taxi-trips/pipeline/analyze.py',
    parts: [
      {
        lines: [68, 75],
        language: 'python',
        code: `def concentration(R: np.ndarray) -> dict:
    """R: (k, Z) count rows. Returns n50, n80, top5 share and active share for each row."""
    R = np.atleast_2d(R).astype(float)
    tot = R.sum(axis=1, keepdims=True)
    S = -np.sort(-R, axis=1)
    cum = np.cumsum(S, axis=1) / tot
    return {"n50": (cum < 0.5).sum(axis=1) + 1, "n80": (cum < 0.8).sum(axis=1) + 1,
            "top5": cum[:, 4], "active": (R > 0).mean(axis=1)}`,
      },
    ],
  },
  // 003
  'draw-on': {
    about: 'Measures how bunched together pickups are, for cabs and apps separately, with a likely range around each number.',
    file: 'Projects/nyc-taxi-trips/pipeline/run_q1.py',
    parts: [
      {
        lines: [66, 80],
        language: 'python',
        code: `    rows = []
    for s in C.SERVICES:
        pt = A.concentration(T[s])
        R = np.einsum("bw,wdz->bdz", Wt, X[s])
        bt = A.concentration(R.reshape(-1, R.shape[2]))
        boots[s] = {k: v.reshape(C.B, 6) for k, v in bt.items()}
        for k, dp in enumerate(DPS):
            row = {"service": s, "daypart": dp, "valid_trips": int(T[s][k].sum())}
            for key in ("n50", "n80", "top5", "active"):
                lo, hi = A.pct_ci(boots[s][key][:, k])
                row.update({key: float(pt[key][k]), f"{key}_lo": lo, f"{key}_hi": hi})
            rows.append(row)
        conc[s] = {"n50": pt["n50"][0], "n80": pt["n80"][0]}
    cdf = pd.DataFrame(rows)
    cdf.to_csv(out / "q1_concentration.csv", index=False)`,
      },
    ],
  },
  // 004
  tension: {
    about: 'Takes the top-five share of rides leaving each airport and subtracts the top-five share of all pickups.',
    file: 'Projects/nyc-taxi-trips/pipeline/run_q2.py',
    parts: [
      {
        lines: [56, 61],
        language: 'python',
        code: `    for s in C.SERVICES:
        P = per[s]["P"]
        overall_pt = float(top5_share(P.sum(0))[0])
        overall_rep = top5_share(Wt @ P)
        for a in C.AIRPORTS:
            Dm = per[s]["D"][a]`,
      },
      {
        lines: [71, 79],
        language: 'python',
        code: `            t5_pt = float(top5_share(Dm.sum(0))[0])
            reps = Wt @ Dm
            # a replicate with zero airport trips (possible for tiny pairs) has no share: mark nan
            tot = reps.sum(1)
            with np.errstate(invalid="ignore", divide="ignore"):
                t5_rep = np.where(tot > 0, top5_share(np.where(tot[:, None] > 0, reps, 1.0)), np.nan)
            delta_rep = (t5_rep - overall_rep) * 100
            ok = ~np.isnan(delta_rep)
            delta_pt = (t5_pt - overall_pt) * 100`,
      },
    ],
  },
  // 005
  sweep: {
    about: 'Compares the night share of rides on weekends and weekdays, month by month.',
    file: 'Projects/nyc-taxi-trips/pipeline/run_q3.py',
    parts: [
      {
        lines: [58, 72],
        language: 'python',
        code: `def monthly_decision(t, label):
    """Per month: pooled night shares by day type, gap_m, spread_m (Mon-Thu), Welch test, Hedges g, bootstrap margin CI."""
    rng = np.random.default_rng(C.SEED + 3)
    rows = []
    for m, g in t.groupby("month"):
        wkd, wke = g[g.dtype == "weekday"], g[g.dtype == "weekend"]
        if len(wkd) < 2 or len(wke) < 2:
            continue
        pooled = lambda x: x.night.sum() / x.total.sum()
        gap = pooled(wke) - pooled(wkd)
        dows = {d: g[(g.dow == d) & (g.dtype == "weekday")] for d in DOW_MON_THU}
        sh = {d: pooled(x) for d, x in dows.items() if len(x)}
        spread = max(sh.values()) - min(sh.values())
        # Welch on day-level shares (one-sided: weekend > weekday)
        tt = stats.ttest_ind(wke.share, wkd.share, equal_var=False, alternative="greater")`,
      },
    ],
  },
  // 006
  scale: {
    about: 'Counts the rides that start or end in the toll zone, and all rides, by week and by month.',
    file: 'Projects/nyc-taxi-trips/pipeline/run_q4.py',
    parts: [
      {
        lines: [33, 41],
        language: 'python',
        code: `def period_weekly(service, year):
    """Weekly vectors for one period: numerator, denominator, all trips, in-zone (any validity)."""
    f = A.load_cache(service, "flags", JAN_SEP(year))
    f["week"] = A.week_start(f.date)
    f["valid"] = f.vpu & f.vdo
    g = f.assign(num=np.where(f.valid & f.inzone, f.n, 0), den=np.where(f.valid, f.n, 0), inz_all=np.where(f.inzone, f.n, 0))
    wk = g.groupby("week")[["num", "den", "inz_all", "n"]].sum().sort_index()
    mon = g.assign(month=g.date.dt.month).groupby("month")[["num", "den", "inz_all", "n"]].sum()
    return wk, mon`,
      },
    ],
  },
};

export default snippets;
