const openingPosition = 120;

export const trades = {
  buy: { label: "Buy 40 units", units: 40 },
  sell: { label: "Sell 25 units", units: -25 },
};

export function positionFor(side) {
  return openingPosition + trades[side].units;
}

export { openingPosition };

export const reviewMemo = {
  title: "Continuing review",
  id: "Policy memo 14 · § 4",
  before: "The program office must complete its annual review ",
  evidence: "within 90 days of the close of the reporting year",
  after: ". The office should file a copy with the program records.",
};

export const reviewQuestions = {
  deadline: { label: "When is the annual review due?", topic: "annual review", answer: "Within 90 days of the close of the reporting year.", source: reviewMemo.id },
  waiver: { label: "Who can waive the review?", topic: "annual review", answer: "The retrieved passage names no waiver authority.", source: null },
};

export const reviewArchive = [
  { number: "01", title: "Program scope", subject: "Standards and guidelines", topic: "scope" },
  { number: "05", title: "Filing instructions", subject: "Program records and review", topic: "filing" },
  { number: "09", title: "Intake procedure", subject: "Administrative records", topic: "intake" },
  { number: "14", title: reviewMemo.title, subject: "Review date and filing", topic: "annual review", passage: reviewMemo },
  { number: "20", title: "Year-end report", subject: "Program outcomes", topic: "outcomes" },
  { number: "27", title: "Record schedule", subject: "Office and procedure", topic: "records" },
];

export const claimRows = [
  { id: "CL–02", page: 6 },
  { id: "CL–04", page: 12 },
  { id: "CL–08", page: 24 },
  { id: "CL–12", page: 31 },
  { id: "CL–17", page: 42 },
];

const filingIndex = new Map(claimRows.map(row => [row.id, row]));
export const claimId = "CL–08";

export function lookupClaim(mode, id, rows = claimRows, index = filingIndex) {
  if (mode === "index") {
    const match = index.get(id);
    return { visited: match ? [match] : [], match };
  }

  const end = rows.findIndex(row => row.id === id);
  const visited = end < 0 ? rows : rows.slice(0, end + 1);
  return { visited, match: end < 0 ? undefined : visited.at(-1) };
}

export const sampleFill = { id: "KITE-F01", units: trades.buy.units };

export function applyFill(applied, fill) {
  return applied.some(item => item.id === fill.id) ? applied : [...applied, fill];
}

export function filledPosition(applied) {
  return applied.reduce((position, fill) => position + fill.units, openingPosition);
}

export function retrieveReview(question, memoAvailable) {
  const query = reviewQuestions[question];
  const document = reviewArchive.find(entry => entry.topic === query.topic && (memoAvailable || entry.passage !== reviewMemo));
  const memo = document?.passage ?? null;
  return {
    memo,
    source: memo && memo.id === query.source ? memo.id : null,
    answer: memo ? query.answer : "The available memos do not support an answer.",
  };
}

export const filingRows = [
  claimRows[0],
  ...Array.from({ length: 8 }, (_, index) => ({ id: `CL–${30 + index}`, page: 7 + Math.floor(index / 2) })),
  claimRows[1],
  ...Array.from({ length: 8 }, (_, index) => ({ id: `CL–${38 + index}`, page: 13 + Math.floor(index * 1.25) })),
  claimRows[2],
  { id: "CL–46", page: 24 },
  claimRows[3],
  { id: "CL–47", page: 32 },
  claimRows[4],
  { id: "CL–48", page: 44 },
];

const expandedIndex = new Map(filingRows.map(row => [row.id, row]));

export function lookupFiling(mode, id) {
  return lookupClaim(mode, id, filingRows, expandedIndex);
}

const acceptedFill = applyFill([], sampleFill);
const repeatedFill = applyFill(acceptedFill, sampleFill);

export function receiptUnits({ booked, duplicate }) {
  return filledPosition(!booked ? [] : duplicate ? repeatedFill : acceptedFill);
}

// Align the receipt with the first ticket docking and the copy hitting the stop.
export function replayReceipt(progress) {
  const booked = progress >= 0.47;
  const duplicate = progress >= 0.78;
  return { booked, duplicate, progress };
}
