import type { Snippet } from '../../lib/snippet';

// Copied line by line from BookiChoi/BA-Portfolio at the commit in src/lib/snippet.ts. Never edit
// the code. Between two parts, the page shows a "..." comment. Keys: the `figure` of the section.
const snippets: Record<string, Snippet> = {
  // 001
  rank: {
    about: 'Adds up estimated revenue per unregistered host, then the running share of the total, biggest first.',
    file: 'Projects/airbnb-nyc-business-analytics/pipeline/analyze.py',
    parts: [
      {
        lines: [507, 522],
        language: 'sql',
        code: `    WITH eligible_listings AS (
        SELECT * FROM listings WHERE minimum_nights < {REGISTRATION_MIN_NIGHTS_THRESHOLD}
    ),
    unlicensed_listings AS (
        SELECT * FROM eligible_listings WHERE license IS NULL
    ),
    host_revenue AS (
        SELECT
            host_id,
            COUNT(*)                                  AS listing_count,
            SUM(COALESCE(estimated_revenue_l365d, 0)) AS host_revenue
        FROM unlicensed_listings
        GROUP BY host_id
    )
    SELECT
        host_id,`,
      },
      {
        lines: [530, 537],
        language: 'sql',
        code: `        ROUND(
            SUM(host_revenue) OVER (
                ORDER BY host_revenue DESC
                ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
            ) * 100.0 / SUM(host_revenue) OVER (), 2
        )                                                                 AS cumulative_pct
    FROM host_revenue
    ORDER BY revenue_rank`,
      },
    ],
  },
  // 002
  dim: {
    about: "Adds up estimated revenue for every borough and room type, then each group's share of the total.",
    file: 'Projects/airbnb-nyc-business-analytics/pipeline/analyze.py',
    parts: [
      {
        lines: [75, 79],
        language: 'sql',
        code: `    SELECT
        l.neighbourhood_group_cleansed                              AS borough,
        l.room_type                                                 AS room_type,
        COUNT(*)                                                    AS listing_count,
        SUM(l.estimated_revenue_l365d)                              AS total_revenue,`,
      },
      {
        lines: [86, 86],
        language: 'sql',
        code: `    FROM listings AS l`,
      },
      {
        lines: [95, 97],
        language: 'sql',
        code: `    WHERE l.estimated_revenue_l365d IS NOT NULL
    GROUP BY borough, room_type
    ORDER BY total_revenue DESC`,
      },
      {
        lines: [101, 106],
        language: 'python',
        code: `    total_market_revenue = segment["total_revenue"].sum()
    segment["revenue_share_pct"] = (
        segment["total_revenue"] / total_market_revenue * 100
    ).round(2)
    segment["active_rate_pct"] = (segment["active_rate"] * 100).round(1)
    segment["cumulative_share_pct"] = segment["revenue_share_pct"].cumsum().round(2)`,
      },
    ],
  },
  // 003
  mirror: {
    about: 'Compares superhosts with other hosts in each group: average revenue, how many times higher, and whether it could be chance.',
    file: 'Projects/airbnb-nyc-business-analytics/pipeline/analyze.py',
    parts: [
      {
        lines: [160, 176],
        language: 'python',
        code: `    for (borough, room_type), g in sup_df.groupby(["borough", "room_type"]):
        sup = g[g["host_is_superhost"] == "t"]["revenue"]
        reg = g[g["host_is_superhost"] == "f"]["revenue"]
        u_stat, p_value = stats.mannwhitneyu(sup, reg, alternative="two-sided")
        results.append(
            {
                "borough": borough,
                "room_type": room_type,
                "superhost_n": len(sup),
                "superhost_mean": sup.mean(),
                "regular_n": len(reg),
                "regular_mean": reg.mean(),
                "lift_x": sup.mean() / reg.mean(),
                "u_statistic": u_stat,
                "p_value": p_value,
            }
        )`,
      },
    ],
  },
  // 004
  overtake: {
    about: "Fits a steady yearly growth rate to each borough's review counts, before and after COVID.",
    file: 'Projects/airbnb-nyc-business-analytics/pipeline/analyze.py',
    parts: [
      {
        lines: [294, 299],
        language: 'python',
        code: `    def _growth(sub: pd.Series) -> tuple[float, float, float]:
        slope, _intercept, r_value, p_value, _std_err = stats.linregress(
            sub.index, np.log(sub)
        )
        growth_pct = (np.exp(slope) - 1) * 100
        return growth_pct, r_value**2, p_value`,
      },
      {
        lines: [306, 309],
        language: 'python',
        code: `    for period_name, (start, end) in periods:
        for borough in boroughs:
            sub = trend_pivot.loc[start:end, borough]
            growth_pct, r2, p_value = _growth(sub)`,
      },
    ],
  },
  // 005
  scan: {
    about: "Counts short-stay listings by borough and registration status, then each borough's share of the unregistered ones.",
    file: 'Projects/airbnb-nyc-business-analytics/pipeline/analyze.py',
    parts: [
      {
        lines: [391, 407],
        language: 'sql',
        code: `    WITH eligible_listings AS (
        SELECT *
        FROM listings
        WHERE minimum_nights < {REGISTRATION_MIN_NIGHTS_THRESHOLD}
    )
    SELECT
        neighbourhood_group_cleansed AS borough,
        CASE
            WHEN license IS NULL   THEN 'Unlicensed'
            WHEN license = 'Exempt' THEN 'Exempt'
            ELSE 'Licensed'
        END AS license_status,
        COUNT(*)                                        AS listing_count,
        SUM(COALESCE(estimated_revenue_l365d, 0))       AS total_revenue
    FROM eligible_listings
    GROUP BY borough, license_status
    ORDER BY borough, license_status`,
      },
      {
        lines: [440, 443],
        language: 'python',
        code: `    unlicensed = risk[risk["license_status"] == "Unlicensed"].copy()
    unlicensed["share_of_all_unlicensed_pct"] = (
        unlicensed["listing_count"] / unlicensed["listing_count"].sum() * 100
    ).round(1)`,
      },
    ],
  },
};

export default snippets;
