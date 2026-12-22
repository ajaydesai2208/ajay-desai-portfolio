import { comparison } from "../../flight/studies.js";
import { positionSize, riskProfiles } from "../../studies/featured-model.js";

export const instruments = {
  A: { name: "Alder", implied: 9, atr: 2.35 },
  B: { name: "Bracken", implied: 6, atr: 4.7 },
};

const defaults = { Conservative: 5, Balanced: 8, Aggressive: 12 };
const multiples = { Conservative: 2, Balanced: 1.5, Aggressive: 1 };
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const positive = (value) => Number.isFinite(value) && value > 0;
const cents = (value) => Number(value.toFixed(2));

export function researchBrief(indexed, selected) {
  const series = comparison(indexed).map((track) => ({
    ...track,
    ...instruments[track.label],
  }));
  const closes = comparison(false).find(({ label }) => label === selected).values;
  const instrument = series.find(({ label }) => label === selected);
  return { series, instrument, closes, entry: closes.at(-1) };
}

export function sizingNotes({ equity, entry, profile, implied, atr }) {
  const baseline = Number.isFinite(implied) ? clamp(.75 * implied, 3, 20) : defaults[profile];
  const atrPercent = positive(atr) && positive(entry) ? atr / entry * 100 : null;
  const atrStop = atrPercent === null ? null : atrPercent * multiples[profile];
  const candidates = [atrPercent && 1.2 * atrPercent, positive(implied) && .5 * implied].filter(positive);
  const planStop = candidates.length ? Math.max(...candidates) : 3;
  return {
    baseline: sizingResult(equity, entry, baseline, profile, "summary"),
    atr: sizingResult(equity, entry, atrStop, profile, "summary"),
    plan: sizingResult(equity, entry, planStop, profile, "plan"),
  };
}

export function sizingResult(equity, entry, stop, profile, mode) {
  if (!Object.hasOwn(riskProfiles, profile)) return null;
  const result = positionSize(equity, entry, stop, profile, mode);
  if (!result) return null;
  const { distance } = result;
  return {
    ...result,
    stopPrice: cents(entry - distance),
    targetOne: cents(entry + 1.5 * distance),
    targetTwo: cents(entry + 3 * distance),
  };
}
