import test from "node:test";
import assert from "node:assert/strict";
import {
  dealerDraft, healthCheckIsCurrent, initialDealer, publicationStatus, searchMetadata, updateDealer,
} from "../src/career41/dealerState.js";

const act = (state, type, value) => updateDealer(state, { type, value });

test("approval and publish are idempotent and reject stale or invalid inputs", () => {
  const approved = act(initialDealer, "approve");
  assert.equal(act(approved, "approve"), approved);
  assert.equal(act(approved, "price-ceiling", "15000"), approved);
  assert.equal(act(approved, "price-ceiling", "-1"), approved);
  assert.equal(act(approved, "vehicle-type", "Unknown"), approved);

  const changed = act(approved, "vehicle-type", "Touring");
  const empty = act(changed, "price-ceiling", "9000");
  assert.equal(act(empty, "approve"), empty);
  assert.equal(act(changed, "publish"), changed);

  const published = act(approved, "publish");
  assert.equal(act(published, "publish"), published);
  const edited = act(published, "price-ceiling", "9000");
  assert.equal(edited.published, approved.approved);
  assert.equal(act(edited, "publish"), edited);
  assert.equal(publicationStatus(edited), "outdated");
});

test("reviewed rebate only changes eligible draft listings until the next publish", () => {
  const approved = act(initialDealer, "approve");
  const published = act(approved, "publish");
  assert.equal(act(published, "apply-offer"), published);

  const preview = act(published, "preview-offer");
  assert.deepEqual(dealerDraft(preview).offers, []);
  assert.equal(preview.approved, approved.approved);
  assert.equal(act(preview, "preview-offer"), preview);

  const applied = act(preview, "apply-offer");
  assert.deepEqual(dealerDraft(applied).offers.map(vehicle => vehicle.id), ["switchback"]);
  assert.equal(applied.approved, null);
  assert.equal(act(applied, "apply-offer"), applied);
  assert.deepEqual(applied.published.offers, []);
  assert.equal(act(applied, "publish"), applied);

  const republished = act(act(applied, "approve"), "publish");
  const removed = act(republished, "remove-offer");
  assert.equal(removed.published, republished.published);
  assert.deepEqual(dealerDraft(removed).offers, []);
  assert.equal(removed.approved, null);
});

test("an unrelated rebate does not invalidate a Road-only approval", () => {
  const road = act(act(initialDealer, "vehicle-type", "Road"), "approve");
  const applied = act(act(road, "preview-offer"), "apply-offer");
  assert.equal(applied.approved, road.approved);
  assert.deepEqual(act(applied, "publish").published.offers, []);
});

test("SEO follows live inputs and health requires a fresh check for the current snapshot", () => {
  const checked = act(initialDealer, "check-health");
  assert.equal(checked.healthCheck.result, "unpublished");
  assert.equal(healthCheckIsCurrent(checked), true);
  assert.equal(act(checked, "check-health"), checked);

  const inspected = act(checked, "inspect-seo");
  const road = act(inspected, "vehicle-type", "Road");
  assert.equal(road.seoOpen, true);
  assert.equal(healthCheckIsCurrent(road), false);
  assert.match(searchMetadata(dealerDraft(road)).title, /Road motorcycles/);
  assert.match(searchMetadata(dealerDraft(road)).description, /Ridgeline 700/);
  assert.doesNotMatch(searchMetadata(dealerDraft(road)).description, /Switchback/);
  assert.match(searchMetadata(dealerDraft(act(road, "price-ceiling", "9000"))).description, /Add matching inventory/);

  const published = act(act(road, "approve"), "publish");
  assert.equal(healthCheckIsCurrent(published), false);
  const rechecked = act(published, "check-health");
  assert.equal(rechecked.healthCheck.result, "current");
  assert.equal(healthCheckIsCurrent(rechecked), true);
  assert.equal(act(rechecked, "reset"), initialDealer);
});
