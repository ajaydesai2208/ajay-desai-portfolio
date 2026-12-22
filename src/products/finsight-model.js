const original = [
  { id: "TX-01", merchant: "Paper Moon", amount: 12, category: "Shopping" },
  { id: "TX-02", merchant: "North Market", amount: 34, category: "Groceries" },
];
const incoming = [
  original[0],
  { id: "TX-03", merchant: "Paper Moon", amount: 8, category: "Shopping" },
];

export const initialFinsight = {
  connected: false,
  bank: [],
  posted: [],
  sync: null,
  merchantRule: false,
  hypothetical: false,
  insight: false,
  event: null,
};

const total = (rows) => rows.reduce((sum, row) => sum + row.amount, 0);

function unpostedExpenses({ bank, posted, merchantRule }) {
  const postedIds = new Set(posted.map((row) => row.id));
  return bank.filter((row) => row.amount > 0 && !postedIds.has(row.id)).map((row) => ({
    ...row,
    budget: merchantRule && row.merchant.toLowerCase().includes("paper moon") ? "Books" : row.category,
  }));
}

export function finsightView(state) {
  const pending = unpostedExpenses(state);
  const bankTotal = total(state.bank);
  const postedTotal = total(state.posted);
  const budgets = ["Groceries", "Shopping", "Books"].map((label) => ({
    label,
    posted: total(state.posted.filter((row) => row.budget === label)),
    incoming: total(pending.filter((row) => row.budget === label)),
  }));

  return {
    bankTotal,
    postedTotal,
    batch: state.sync ? incoming : [],
    budgets,
    pending,
    hypotheticalTotal: state.sync ? bankTotal + incoming[0].amount : null,
    insightExpense: state.insight ? state.posted.find((row) => row.id === "TX-03") : null,
  };
}

export function updateFinsight(state, action) {
  if (!state.connected) {
    if (action.type !== "connect") return state;
    return {
      ...state,
      connected: true,
      bank: original,
      posted: original.map((row) => ({ ...row, budget: row.category })),
      event: "connect",
    };
  }

  switch (action.type) {
    case "sync": {
      const rows = new Map(state.bank.map((row) => [row.id, row]));
      const added = [];
      const repeated = [];
      for (const row of incoming) {
        if (rows.has(row.id)) {
          repeated.push(row.id);
        } else {
          rows.set(row.id, row);
          added.push(row.id);
        }
      }
      return {
        ...state,
        bank: [...rows.values()],
        sync: { added, repeated },
        event: "sync",
      };
    }
    case "rule":
      if (!unpostedExpenses(state).length || typeof action.merchant !== "boolean") return state;
      return { ...state, merchantRule: action.merchant, event: "rule" };
    case "hypothetical":
      return state.sync
        ? { ...state, hypothetical: !state.hypothetical, event: "hypothetical" }
        : state;
    case "import": {
      if (!state.sync) return state;
      const pending = unpostedExpenses(state);
      return {
        ...state,
        posted: pending.length ? [...state.posted, ...pending] : state.posted,
        event: pending.length ? "import" : "reimport",
      };
    }
    case "ask":
      return state.posted.some((row) => row.id === "TX-03")
        ? { ...state, insight: !state.insight, event: "ask" }
        : state;
    default:
      return state;
  }
}

// A read-only worked example. Never dispatch this into a visitor's ledger.
export function reconciliationExample() {
  const connected = updateFinsight(initialFinsight, { type: "connect" });
  const sample = updateFinsight(connected, { type: "sync" });
  const [repeat] = sample.sync.repeated;
  return { repeat, expense: connected.posted.find(row => row.id === repeat), ...finsightView(sample) };
}
