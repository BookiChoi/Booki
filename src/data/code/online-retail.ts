import type { Snippet } from '../../lib/snippet';

// Copied line by line from BookiChoi/BA-Portfolio at the commit in src/lib/snippet.ts. Never edit
// the code. Between two parts, the page shows a "..." comment. Keys: the `figure` of the section.
const snippets: Record<string, Snippet> = {
  // 001
  cluster: {
    about: 'Sorts customers by spending and works out how much of the sales the top fifth brings in.',
    file: 'Projects/online-retail-growth-analysis/pipeline/analyze.py',
    parts: [
      {
        lines: [367, 377],
        language: 'python',
        code: `    revenue = (
        cust_df.groupby("CustomerID")["Revenue"].sum().sort_values(ascending=False)
    )
    total_customers = len(revenue)
    top_n = max(1, int(total_customers * 0.20))
    top_share = revenue.iloc[:top_n].sum() / revenue.sum() * 100
    return {
        "total_customers": total_customers,
        "top_20pct_n": top_n,
        "top_20pct_revenue_share": round(top_share, 1),
    }`,
      },
    ],
  },
  // 002
  slide: {
    about: 'Compares the share of orders above four order sizes with the share of sales they bring in.',
    file: 'Projects/online-retail-growth-analysis/pipeline/analyze.py',
    parts: [
      {
        lines: [271, 285],
        language: 'python',
        code: `    total_revenue = order_values["OrderValue"].sum()
    total_orders = len(order_values)
    rows = []
    for threshold in [500, 1_000, 5_000, 10_000]:
        large = order_values[order_values["OrderValue"] > threshold]
        rows.append(
            {
                "Threshold": threshold,
                "OrderCount": len(large),
                "OrderPct": round(len(large) / total_orders * 100, 2),
                "Revenue": round(large["OrderValue"].sum(), 2),
                "RevenuePct": round(large["OrderValue"].sum() / total_revenue * 100, 2),
            }
        )
    return pd.DataFrame(rows)`,
      },
    ],
  },
  // 003
  cut: {
    about: 'Pairs each cancellation with the matching sale from the same day and removes that sale.',
    file: 'Projects/online-retail-growth-analysis/pipeline/clean.py',
    parts: [
      {
        lines: [112, 116],
        language: 'python',
        code: `    is_cancel = df["InvoiceNo"].astype(str).str.startswith("C")
    known = df["CustomerID"].notna()
    keys = ["CustomerID", "StockCode", "Quantity", "UnitPrice"]
    cancels = df.loc[is_cancel & known, keys + ["InvoiceDate"]].copy()
    sales = df.loc[~is_cancel & known & (df["Quantity"] > 0), keys + ["InvoiceDate"]].copy()`,
      },
      {
        lines: [121, 127],
        language: 'python',
        code: `    cancels["Quantity"] = -cancels["Quantity"]
    cancels["_cancel_row"] = cancels.index
    sales["_sale_row"] = sales.index
    cand = cancels.merge(sales, on=keys, suffixes=("_cancel", "_sale"))
    cand = cand[cand["InvoiceDate_sale"] <= cand["InvoiceDate_cancel"]]
    if scope == "same_day":
        cand = cand[cand["InvoiceDate_sale"].dt.normalize() == cand["InvoiceDate_cancel"].dt.normalize()]`,
      },
      {
        lines: [135, 141],
        language: 'python',
        code: `    used_cancels: set = set()
    used_sales: set = set()
    for cancel_row, sale_row in zip(cand["_cancel_row"], cand["_sale_row"]):
        if cancel_row in used_cancels or sale_row in used_sales:
            continue
        used_cancels.add(cancel_row)
        used_sales.add(sale_row)`,
      },
      {
        lines: [151, 151],
        language: 'python',
        code: `    return df.drop(index=list(used_sales))`,
      },
    ],
  },
  // 004
  climb: {
    about: 'Adds up sales for each calendar month.',
    file: 'Projects/online-retail-growth-analysis/pipeline/analyze.py',
    parts: [
      {
        lines: [119, 125],
        language: 'python',
        code: `    result = (
        df.assign(YearMonth=df["InvoiceDate"].dt.to_period("M"))
        .groupby("YearMonth")["Revenue"]
        .sum()
        .reset_index()
        .sort_values("YearMonth")
    )`,
      },
    ],
  },
  // 005
  stack: {
    about: 'Ranks products by sales and keeps a running share of the total.',
    file: 'Projects/online-retail-growth-analysis/pipeline/analyze.py',
    parts: [
      {
        lines: [194, 203],
        language: 'python',
        code: `    df_prod = remove_non_product_descriptions(df)
    revenue = (
        df_prod.groupby("Description")["Revenue"]
        .sum()
        .sort_values(ascending=False)
        .reset_index(name="Revenue")
    )
    total = revenue["Revenue"].sum()
    revenue["cumulative_pct"] = revenue["Revenue"].cumsum() / total * 100
    return revenue`,
      },
    ],
  },
  // 006
  arc: {
    about: 'Splits total sales into the UK and everywhere else.',
    file: 'Projects/online-retail-growth-analysis/pipeline/analyze.py',
    parts: [
      {
        lines: [50, 58],
        language: 'python',
        code: `    total = df["Revenue"].sum()
    uk = df[df["Country"] == "United Kingdom"]["Revenue"].sum()
    others = total - uk
    return pd.DataFrame(
        {
            "Label": ["United Kingdom", "Other Countries"],
            "Revenue": [uk, others],
        }
    )`,
      },
    ],
  },
};

export default snippets;
