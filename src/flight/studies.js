const prices = {
  A: [48, 50, 49, 53, 52, 56],
  B: [120, 119, 122, 121, 125, 126],
};

export function comparison(indexed) {
  return Object.entries(prices).map(([label, samples]) => ({
    label,
    values: samples.map((price) => indexed ? Math.round(price / samples[0] * 1000) / 10 : price),
    change: Math.round((samples.at(-1) / samples[0] - 1) * 1000) / 10,
  }));
}

const firstImport = [
  { id: "TX-01", merchant: "Paper Moon", cents: 1200 },
  { id: "TX-02", merchant: "North Market", cents: 3400 },
];
const replayImport = [
  firstImport[0],
  { id: "TX-03", merchant: "Paper Moon", cents: 800 },
];

export function reconcile(replayed, mapped) {
  const rows = new Map(firstImport.map((row) => [row.id, row]));
  const skipped = [];
  if (replayed) {
    for (const row of replayImport) {
      if (rows.has(row.id)) skipped.push(row.id);
      else rows.set(row.id, row);
    }
  }

  const transactions = Array.from(rows.values(), (row) => ({
    ...row,
    budget: mapped && row.merchant === "Paper Moon" ? "Subscriptions" : "Unassigned",
  }));
  return {
    transactions,
    skipped,
    total: transactions.reduce((sum, row) => sum + row.cents, 0),
    subscriptions: transactions.reduce((sum, row) => sum + (row.budget === "Subscriptions" ? row.cents : 0), 0),
  };
}

export const feedbackCases = [
  {
    title: "Missed request",
    message: "Search keeps timing out. Please let me save my filters.",
    expected: { Sentiment: "Negative", Themes: "Search, filters", Requests: "Save filters" },
    extracted: { Sentiment: "Negative", Themes: "Search, filters", Requests: "" },
  },
  {
    title: "Explicit request",
    message: "Exports work well. Please add CSV export to the activity view.",
    expected: { Sentiment: "Positive", Themes: "Exports", Requests: "CSV export for activity" },
    extracted: { Sentiment: "Positive", Themes: "Exports", Requests: "CSV export for activity" },
  },
];

export function evaluateFeedback({ expected, extracted }) {
  return Object.entries(expected).map(([dimension, value]) => ({
    dimension,
    expected: value,
    extracted: extracted[dimension],
    match: value === extracted[dimension],
  }));
}
