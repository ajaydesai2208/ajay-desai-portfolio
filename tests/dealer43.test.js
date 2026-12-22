import assert from "node:assert/strict";
import test from "node:test";
import {
  dealerDraft, healthCheckIsCurrent, initialDealer, inventory, priceAfterRebate, publicationStatus, updateDealer,
} from "../src/career41/dealerState.js";

const act = (state, type) => updateDealer(state, { type });

test("only the eligible card has a price after the sample rebate", () => {
  assert.deepEqual(inventory.map(priceAfterRebate), [8290, null, null]);
});

test("removing the rebate makes the checked page stale until approval, publication and recheck", () => {
  const promoted = act(act(initialDealer, "preview-offer"), "apply-offer");
  const published = act(act(act(promoted, "approve"), "publish"), "check-health");
  const removed = act(published, "remove-offer");

  assert.equal(published.healthCheck.result, "current");
  assert.equal(dealerDraft(removed).title, published.published.title);
  assert.equal(removed.published, published.published);
  assert.equal(removed.published.offers.length, 1);
  assert.equal(publicationStatus(removed), "outdated");
  assert.equal(healthCheckIsCurrent(removed), false);
  assert.equal(act(removed, "publish"), removed);

  const stale = act(removed, "check-health");
  assert.equal(stale.healthCheck.result, "outdated");
  const ready = act(stale, "approve");
  assert.equal(ready.published, published.published);
  const updated = act(ready, "publish");
  assert.deepEqual(updated.published.offers, []);
  assert.equal(act(updated, "publish"), updated);
  assert.equal(healthCheckIsCurrent(updated), false);
  assert.equal(act(updated, "check-health").healthCheck.result, "current");
});
