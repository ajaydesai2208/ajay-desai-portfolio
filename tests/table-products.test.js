import assert from "node:assert/strict";
import test from "node:test";
import { dinnerMatches, pantry, startingPantry, toggleIngredient } from "../src/products/table/fridge-model.js";
import { researchBrief, sizingNotes, sizingResult } from "../src/products/table/quant-model.js";
import { missingSale, openingLedger, salesFigures, updateLedger } from "../src/products/table/sales-model.js";

test("the brief rebases both instruments while retaining Bracken and its original closing evidence", () => {
  const prices = researchBrief(false, "B");
  assert.deepEqual(prices.series.map(({ values }) => [values[0], values.at(-1)]), [[48, 56], [120, 126]]);
  const indexed = researchBrief(true, "B");
  assert.deepEqual(indexed.series.map(({ values }) => [values[0], values.at(-1)]), [[100, 116.7], [100, 105]]);
  assert.equal(indexed.instrument.name, "Bracken");
  assert.equal(indexed.instrument.change, 5);
  assert.deepEqual(indexed.closes, [120, 119, 122, 121, 125, 126]);
  assert.equal(indexed.entry, prices.entry);
  assert.equal(researchBrief(true, "A").instrument.change, 16.7);
});

test("source sizing uses different implied-move and ATR stops for a whole-share summary and plan", () => {
  const inputs = { equity: 10000, entry: 56, profile: "Balanced", implied: 9, atr: 2.35 };
  const { baseline, atr, plan } = sizingNotes(inputs);
  assert.equal(baseline.percent, 6.75);
  assert.equal(baseline.shares, 26);
  assert.ok(Math.abs(atr.distance - 3.525) < 1e-12);
  assert.equal(atr.shares, 28);
  assert.equal(plan.percent, 1.2 * (2.35 / 56 * 100));
  assert.equal(plan.stopPrice, 53.18);
  assert.equal(plan.targetOne, 60.23);
  assert.equal(plan.targetTwo, 64.46);
  assert.equal(plan.shares, 35);
  const aggressive = sizingNotes({ ...inputs, profile: "Aggressive" });
  assert.equal(aggressive.atr.shares, 85);
  assert.equal(aggressive.plan.percent, plan.percent);
});

test("signal fallbacks and bounds differ between the baseline summary and the trade plan", () => {
  const inputs = { equity: 10000, entry: 100, profile: "Balanced" };
  const missing = sizingNotes(inputs);
  assert.equal(missing.baseline.percent, 8);
  assert.equal(missing.atr, null);
  assert.equal(missing.plan.percent, 3);
  const narrow = sizingNotes({ ...inputs, implied: 1 });
  assert.equal(narrow.baseline.percent, 3);
  assert.equal(narrow.plan.percent, 1);
  const wide = sizingNotes({ ...inputs, implied: 60, atr: 30 });
  assert.equal(wide.baseline.percent, 20);
  assert.equal(wide.atr.percent, 45);
  assert.equal(wide.plan.percent, 12);
  const impliedLeads = sizingNotes({ ...inputs, implied: 14, atr: 2 });
  assert.equal(impliedLeads.plan.percent, 7);
});

test("manual sizing keeps full precision for shares, allows a zero plan, and rejects zero equity", () => {
  const size = (equity, stop, mode = "summary") => sizingResult(equity, 100, stop, "Balanced", mode);
  assert.equal(size(10000, 5).shares, 20);
  assert.equal(size(10000, 6).shares, 16);
  assert.equal(size(10000, 6).exposure, 96);
  assert.equal(size(500, 10).budget, 5);
  assert.equal(size(500, 10).shares, 1);
  assert.equal(size(500, 10).exposure, 10);
  assert.equal(size(500, 10, "plan").shares, 0);
  assert.equal(size(500, .5, "plan").stopPrice, 99);
  assert.equal(size(500, 20, "plan").stopPrice, 88);
  assert.equal(size(0, 10, "summary"), null);
  assert.equal(size(0, 10, "plan"), null);
  const beforeRounding = sizingResult(50, 1, .505, "Balanced", "summary");
  assert.equal(beforeRounding.stopPrice, .99);
  assert.equal(beforeRounding.shares, 99);
});

test("the pantry keeps dated ingredients first and diagnoses diet and availability independently", () => {
  assert.deepEqual(pantry, [
    { name: "Chickpeas", expiry: "2027-01-09" },
    { name: "Spinach", expiry: "2027-01-11" },
    { name: "Cheese", expiry: null },
  ]);
  const matches = (selected, vegan) => dinnerMatches(selected, vegan).filter((meal) => meal.matches).map(({ name }) => name);
  assert.deepEqual(matches(startingPantry, false), ["Chickpea Bowl", "Spinach Gratin"]);
  assert.deepEqual(matches(startingPantry, true), ["Chickpea Bowl"]);
  const withoutChickpeas = toggleIngredient(startingPantry, "Chickpeas");
  const vegan = dinnerMatches(withoutChickpeas, true);
  assert.deepEqual(vegan.map(({ reasons }) => reasons), [["Needs chickpeas"], ["Contains cheese"]]);
  assert.deepEqual(matches(withoutChickpeas, false), ["Spinach Gratin"]);
  assert.deepEqual(matches(toggleIngredient(withoutChickpeas, "Chickpeas"), false), matches(startingPantry, false));
  assert.deepEqual(matches([], false), []);
  assert.deepEqual(dinnerMatches(["Chickpeas"], true)[1].reasons, ["Contains cheese", "Needs spinach"]);
});

test("revealing and hiding a forecast preserves the correction and refits only after recording the sale", () => {
  const opening = salesFigures(openingLedger);
  assert.equal(opening.projected, null);
  const forecast = updateLedger(openingLedger, "forecast");
  assert.equal(salesFigures(forecast).projected[0], 16200);
  const corrected = updateLedger(forecast, "correction");
  const result = salesFigures(corrected);
  assert.deepEqual(result.observed.slice(0, -1), opening.observed.slice(0, -1));
  assert.equal(result.observed.at(-1) - opening.observed.at(-1), missingSale);
  assert.equal(result.observed.at(-1), 16880);
  assert.equal(result.fitted.at(-1), 16330);
  assert.equal(result.projected[0], 16460);
  assert.equal(result.projected.at(-1), 17890);
  const hidden = updateLedger(corrected, "forecast");
  assert.equal(salesFigures(hidden).projected, null);
  assert.deepEqual(salesFigures(hidden).fitted, result.fitted);
  assert.deepEqual(salesFigures(updateLedger(hidden, "forecast")), result);
  assert.deepEqual(salesFigures(updateLedger(corrected, "correction")), salesFigures(forecast));
});
