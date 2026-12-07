// Verified data for the Online Retail project page.
// Source: BA-Portfolio main 69b1905, Projects/online-retail-growth-analysis/ (read-only checks 2026-12-07).
// Data: UCI Online Retail, 2010-12-01 08:26 – 2011-12-09 12:50. Cells = notebooks/business_eda.ipynb.
// Sales = gross sales after cleaning, in GBP.
// DO NOT USE the product quadrant counts in cell 118 (1,996 / 2 / 1,854 / 167): computed with the wrong medians.

export const rows = { raw: 541909, clean: 528997, noCustomerId: 132017, noCustomerIdPct: 25.0, duplicatesKept: 5268 };
export const countries = { raw: 38, clean: 36 };
export const totalSales = 10354889; // README.md:23

// Countries (README.md:23, cell 87; q1_country_revenue.csv :2-5). UK amount ~£8.7M (row not in CSV).
export const countryShare: { country: string; share: number; sales?: number }[] = [
  { country: 'United Kingdom', share: 84.4 },
  { country: 'Netherlands', share: 2.76, sales: 285446 },
  { country: 'Ireland', share: 2.69, sales: 278940 },
  { country: 'Germany', share: 2.19, sales: 227211 },
  { country: 'France', share: 2.01, sales: 207693 },
];
export const otherCountries = 31; // 36 − 5 (arithmetic); shares not in hand, draw unlabelled

// q2_monthly_revenue.csv (YearMonth, Revenue). 2011-12 has 9 days only.
export const monthly: { month: string; sales: number }[] = [
  { month: '2010-12', sales: 821869.83 },
  { month: '2011-01', sales: 613606.86 },
  { month: '2011-02', sales: 523464.94 },
  { month: '2011-03', sales: 714907.93 },
  { month: '2011-04', sales: 528302.101 },
  { month: '2011-05', sales: 766328.24 },
  { month: '2011-06', sales: 759902.4 },
  { month: '2011-07', sales: 714283.551 },
  { month: '2011-08', sales: 742998.17 },
  { month: '2011-09', sales: 1057643.202 },
  { month: '2011-10', sales: 1141033.96 },
  { month: '2011-11', sales: 1500763.14 },
  { month: '2011-12', sales: 469785.02 },
];
export const growthDec10ToNov11Pct = 82.6; // README.md:24
export const partialMonth = { month: '2011-12', days: 9 };
export const novemberShare = { vip: 13.1, nonVip: 15.3 }; // % of each group's sales, cell 118

// Same-day cancellation rule (added after the EDA; README.md:243-255, archived_eda.ipynb cell 11).
export const cancelRule = {
  biggestOrder: 168469.6,
  orderedAt: '2011-12-09 09:15',
  cancelledAt: '2011-12-09 09:27', // 12 minutes later
  rowsRemoved: 600,
  ordersRemoved: 171,
  salesRemoved: 294683,
  salesRemovedPct: 2.77,
  before: { '2011-01': 691365, '2011-12': 638793 },
  after: { '2011-01': 613607, '2011-12': 469785 },
  nonVipPeak: { before: '2011-12', after: '2011-11' },
};

// Products (cell 68, 75). Non-products (postage etc.) excluded.
export const products = { total: 4019, top20Count: 803, top20Pct: 78.2, for80Count: 868, for80Pct: 21.6 };

// Orders (cells 81, 83; q4_large_order_impact.csv).
export const orders = { count: 19873, median: 303.78, mean: 521.05, max: 52940.94 };
export const orderThresholds: { over: number; orders: number; ordersPct: number; salesPct: number }[] = [
  { over: 500, orders: 4898, ordersPct: 24.65, salesPct: 66.95 },
  { over: 1000, orders: 1821, ordersPct: 9.16, salesPct: 46.65 },
  { over: 5000, orders: 182, ordersPct: 0.92, salesPct: 16.72 },
  { over: 10000, orders: 51, ordersPct: 0.26, salesPct: 8.33 },
];

// Customers with an ID (cells 104, 110-118, pipeline/analyze.py:346-349).
// Rule: VIP = orders > 2 AND spend > £671.69; Big Spender = spend > £671.69, orders <= 2;
// Loyal Small Buyer = spend <= £671.69, orders > 2; Casual = both <=.
export const customers = { known: 4331, top20Count: 866, top20Pct: 73.9, medianOrders: 2, medianSpend: 671.69 };
export const customerGroups: { group: string; customers: number; salesPct: number }[] = [
  { group: 'VIP', customers: 1720, salesPct: 85.1 },
  { group: 'Big Spender', customers: 445, salesPct: 6.8 },
  { group: 'Loyal Small Buyer', customers: 283, salesPct: 1.5 },
  { group: 'Casual', customers: 1883, salesPct: 6.5 },
];
