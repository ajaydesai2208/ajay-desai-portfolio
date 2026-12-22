import { monthlyRevenue, revenueFit } from "../../compact/fixtures.js";

export const missingSale = 780;
export const openingLedger = { forecast: false, corrected: false };

export function updateLedger(state, action) {
  if (action === "forecast") return { ...state, forecast: !state.forecast };
  if (action === "correction") return { ...state, corrected: !state.corrected };
  return state;
}

export function salesFigures({ corrected, forecast }) {
  const observed = monthlyRevenue(corrected);
  const { fitted, projected, slope } = revenueFit(observed);
  return { observed, fitted, projected: forecast ? projected : null, slope };
}
