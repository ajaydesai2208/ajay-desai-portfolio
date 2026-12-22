import { clips } from "../flight/feed.js";

const recorded = [
  { id: "TX-01", merchant: "Paper Moon", amount: 12, category: "Shopping" },
  { id: "TX-02", merchant: "North Market", amount: 34, category: "Groceries" },
];
const incoming = [recorded[0], { id: "TX-03", merchant: "Paper Moon", amount: 8, category: "Shopping" }];

export function spending(mode) {
  const original = new Map(recorded.map((row) => [row.id, row]));
  const skipped = [];
  if (mode !== "ready") {
    for (const row of incoming) {
      if (original.has(row.id)) skipped.push(row.id);
      else original.set(row.id, row);
    }
  }

  const rows = [...original.values()];
  if (mode === "hypothetical") rows.push({ ...incoming[0], id: "TX-01-copy" });

  const totals = { Groceries: 0, Shopping: 0, Books: 0 };
  for (const row of rows) {
    const budget = mode === "merchant" && row.merchant.toLowerCase().includes("paper moon")
      ? "Books" : row.category;
    totals[budget] += row.amount;
  }
  return { totals, total: Object.values(totals).reduce((sum, value) => sum + value, 0), skipped };
}

export const riskProfiles = { Conservative: 0.005, Balanced: 0.01, Aggressive: 0.02 };

export function positionSize(equity, spot, stopPercent, profile, mode) {
  if (![equity, spot, stopPercent].every((value) => Number.isFinite(value) && value > 0)) return null;
  const budget = equity * riskProfiles[profile];
  const percent = mode === "plan" ? Math.min(12, Math.max(1, stopPercent)) : stopPercent;
  const stop = spot * (1 - percent / 100);
  const distance = mode === "plan" ? spot - stop : spot * (percent / 100);
  const divisor = mode === "plan" ? Math.max(distance, 0.000001) : distance;
  const shares = Math.max(mode === "plan" ? 0 : 1, Math.floor(budget / divisor));
  return { budget, distance, percent, shares, exposure: shares * distance };
}

export const retryDelays = [1, 1, 2, 4, 8, 16, 32];
export const initialLink = {
  link: "offline", phase: "ready", retries: 0, received: 0, broadcasts: 0, message: 0,
};

function broadcast(state) {
  const received = state.received + Number(state.link !== "offline");
  return {
    ...state,
    received,
    broadcasts: state.broadcasts + 1,
    phase: state.link === "online" ? "delivered" : "pending",
  };
}

export function updateLink(state, action) {
  if (action.type === "link") return { ...state, link: action.value };
  if (action.type === "send" && state.phase !== "pending") {
    return broadcast({ ...state, retries: 0, received: 0, broadcasts: 0, message: state.message + 1 });
  }
  if (action.type === "advance" && state.phase === "pending") {
    return state.retries === retryDelays.length - 1
      ? { ...state, phase: "failed" }
      : broadcast({ ...state, retries: state.retries + 1 });
  }
  return state;
}

const samplePages = [
  { title: "Intake checklist", text: "Include the existing permit number and a contact address with every renewal." },
  { title: "Permit handbook", before: "Renewals use the existing permit number. ", evidence: "File a renewal at least 30 calendar days before the permit expires.", after: " Keep the filing receipt." },
  { title: "Filing receipt", text: "Keep your receipt with your copy of the application." },
];

export function legalEvidence(question, showHandbook) {
  const pages = samplePages.filter((page) => showHandbook || !page.evidence);
  const supportingPage = question === "deadline" ? pages.find((page) => page.evidence) : undefined;
  return { pages, supportingPage };
}

const stopwords = new Set("a an and are as at be for from in into is it of on one or our the to us with".split(" "));
function tokens(value) {
  return new Set((value.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((token) => token.length > 1 && !stopwords.has(token)));
}

function overlap(expected, actual) {
  return [...expected].filter((token) => actual.has(token)).length;
}

export function compareExtraction(expected, actual) {
  const themes = actual.themes.map(tokens);
  const requests = actual.requests.map(tokens);
  return [
    { label: "Sentiment", matched: Number(expected.sentiment === actual.sentiment), count: 1 },
    { label: "Themes", matched: expected.themes.filter((theme) => themes.some((set) => overlap(tokens(theme), set) > 0)).length, count: expected.themes.length },
    { label: "Requests", matched: expected.requests.filter((request) => {
      const expectedTokens = tokens(request);
      return expectedTokens.size > 0 && requests.some((set) => overlap(expectedTokens, set) / expectedTokens.size >= 0.3);
    }).length, count: expected.requests.length },
  ].map((dimension) => ({
    ...dimension,
    score: dimension.count ? dimension.matched / dimension.count
      : Number(dimension.label !== "Requests" || requests.length === 0),
  }));
}

export function searchTitles(query) {
  const term = query.trim().toLowerCase();
  return clips.filter(({ title }) => title.toLowerCase().includes(term));
}
