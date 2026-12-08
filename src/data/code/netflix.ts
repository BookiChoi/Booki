import type { Snippet } from '../../lib/snippet';

// Copied line by line from BookiChoi/BA-Portfolio at the commit in src/lib/snippet.ts. Never edit
// the code. Between two parts, the page shows a "..." comment. Keys: the `figure` of the section.
const snippets: Record<string, Snippet> = {
  // 001
  overlay: {
    about: 'Scores each genre by its weakest seasonal move across all the checks, so one miss is enough to fail.',
    file: 'Projects/netflix-engagement/pipeline/analyze.py',
    parts: [
      {
        lines: [48, 55],
        language: 'python',
        code: `def margins(D, start=0):
    """Directional margins (up, down) per genre: min over the aligned shifts, in pp.

    \`\`start\`\` is the index of the first transition inside the six-transition pattern
    (0 for checks 1 and 2, 1 for check 3 which uses d2..d6).
    """
    sg = SIGN_UP[start:start + D.shape[1]]
    return np.min(D * sg, axis=1), np.min(-D * sg, axis=1)`,
      },
      {
        lines: [85, 92],
        language: 'python',
        code: `def genre_margin(m, names=CHECKS):
    """Genre margin = max over direction of the min over the checks. Returns (margin, direction 0=up/1=down).

    A NaN anywhere (empty stratum) must never pass, so it is mapped to -inf.
    """
    stack = np.stack([m[n] for n in names], axis=0)  # checks x G x 2
    per_dir = np.where(np.isnan(stack).any(axis=0), -np.inf, np.min(stack, axis=0))
    return per_dir.max(axis=1), per_dir.argmax(axis=1)`,
      },
    ],
  },
  // 003
  merge: {
    about: 'Opens the seven half-year reports and stacks every sheet into one table.',
    file: 'Projects/netflix-engagement/pipeline/load.py',
    parts: [
      {
        lines: [38, 54],
        language: 'python',
        code: `def load_reports(source: Path = NETFLIX_DIR) -> pd.DataFrame:
    """Return one row per source row: half, title, hours, release_date, content_type, is_other.

    content_type is 'film' / 'series' from the sheet name, or 'unknown' for H1 2023 (single sheet).
    """
    frames = []
    for half, fname in HALVES:
        path = source / fname
        wb = openpyxl.load_workbook(path, read_only=True)
        sheets = list(wb.sheetnames)
        wb.close()
        for sh in sheets:
            loaded = load_sheet(path, sh)
            c = canonicalize(loaded["df"], sh)
            c["half"] = half
            frames.append(c[["half", "title", "hours_viewed", "release_date", "content_type", "is_other", "sheet"]])
    return pd.concat(frames, ignore_index=True)`,
      },
    ],
  },
  // 004
  toggle: {
    about: "Measures each genre's share of viewing with and without the ten most-watched titles, and how it moves between half-years.",
    file: 'Projects/netflix-engagement/pipeline/analyze.py',
    parts: [
      {
        lines: [43, 45],
        language: 'python',
        code: `def shifts(S):
    """d_i = S[:, i+1] - S[:, i]."""
    return S[:, 1:] - S[:, :-1]`,
      },
      {
        lines: [67, 69],
        language: 'python',
        code: `def variant_shares(H, G, top10, new, carried, weights=None):
    return Variants(group_shares(H, G, weights), group_shares(H, G, weights, mask=~top10),
                    group_shares(H, G, weights, mask=new), group_shares(H, G, weights, mask=carried))`,
      },
      {
        lines: [215, 221],
        language: 'python',
        code: `    top10 = np.zeros_like(H, dtype=bool)
    pos = {k: i for i, k in enumerate(union_kids)}
    for t, h in enumerate(halves):
        g = half_keys[half_keys["half"] == h].sort_values(["hours", "kid"], ascending=[False, True]).head(10)
        for k in g["kid"]:
            if k in pos:
                top10[pos[k], t] = True`,
      },
    ],
  },
  // 005
  scramble: {
    about: 'Puts the half-years in every possible order and counts how often a genre clears the bar.',
    file: 'Projects/netflix-engagement/pipeline/analyze.py',
    parts: [
      {
        lines: [142, 157],
        language: 'python',
        code: `    T = v.c1.shape[1]
    names = CHECKS if fix_first else ("c1",)
    perms = itertools.permutations(range(1, T)) if fix_first else itertools.permutations(range(T))
    Ms = []
    for p in perms:
        idx = np.array((0,) + p) if fix_first else np.array(p)
        vv = Variants(v.c1[:, idx], v.c2[:, idx], v.c3n[:, idx], v.c3c[:, idx])
        g, _ = genre_margin(variant_margins(vv), names=names)
        Ms.append(g[eligible].max())
    Ms = np.array(Ms)
    gm, _ = genre_margin(variant_margins(v), names=names)
    obs = float(gm[eligible].max())
    out = {"n_orderings": int(len(Ms)), "observed_M": obs, "p_value": float(np.mean(Ms >= obs - TOL)),
           "any_pass_fraction": {str(t): float(np.mean(Ms >= t - TOL)) for t in thetas},
           "any_pass_count": {str(t): int(np.sum(Ms >= t - TOL)) for t in thetas}}
    return out, Ms`,
      },
    ],
  },
};

export default snippets;
