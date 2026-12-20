import assert from "node:assert/strict";
import test from "node:test";
import { comparison, evaluateFeedback, feedbackCases, reconcile } from "../src/flight/studies.js";

test("price and indexed views share the same returns and use independent baselines", () => {
  const raw = comparison(false);
  const indexed = comparison(true);
  assert.deepEqual(raw.map(({ values }) => values[0]), [48, 120]);
  assert.deepEqual(indexed.map(({ values }) => values[0]), [100, 100]);
  assert.deepEqual(indexed.map(({ values }) => values.at(-1)), [116.7, 105]);
  assert.deepEqual(indexed.map(({ change }) => change), raw.map(({ change }) => change));
});

test("replaying the second import skips an existing ID and only adds the new transaction", () => {
  assert.equal(reconcile(false, false).total, 4600);
  const replay = reconcile(true, false);
  assert.deepEqual(replay.skipped, ["TX-01"]);
  assert.deepEqual(replay.transactions.map(({ id }) => id), ["TX-01", "TX-02", "TX-03"]);
  assert.equal(replay.total, 5400);
  assert.deepEqual(reconcile(true, false), replay);
});

test("merchant mapping updates the subscription subtotal while preserving total spending", () => {
  assert.equal(reconcile(false, true).subscriptions, 1200);
  const mappedReplay = reconcile(true, true);
  assert.equal(mappedReplay.total, 5400);
  assert.equal(mappedReplay.subscriptions, 2000);
  assert.deepEqual(mappedReplay.transactions.map(({ budget }) => budget), ["Subscriptions", "Unassigned", "Subscriptions"]);
  assert.equal(reconcile(true, false).subscriptions, 0);
});

test("a correct sentiment can coexist with a missed request in fixture evaluation", () => {
  const [missed, explicit] = feedbackCases.map(evaluateFeedback);
  assert.deepEqual(missed.map(({ dimension, match }) => [dimension, match]), [
    ["Sentiment", true], ["Themes", true], ["Requests", false],
  ]);
  assert.equal(missed[2].extracted, "");
  assert(explicit.every(({ match }) => match));
});
