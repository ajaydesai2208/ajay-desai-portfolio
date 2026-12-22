import test from "node:test";
import assert from "node:assert/strict";
import {
  draftCollection, eligibleOfferVehicles, initialDealer, inventory, updateDealer,
} from "../src/career41/dealerState.js";

test("collection filters combine vehicle type and price ceiling", () => {
  assert.deepEqual(draftCollection("All types", "12000").vehicles.map(vehicle => vehicle.id), ["switchback", "ridgeline"]);
  assert.deepEqual(draftCollection("Road", "11490").vehicles.map(vehicle => vehicle.id), ["ridgeline"]);
  assert.deepEqual(draftCollection("Touring", "12000").vehicles, []);
});

test("publishing requires a dealer approval and preserves the approved snapshot", () => {
  assert.equal(updateDealer(initialDealer, { type: "publish" }), initialDealer);
  const approved = updateDealer(initialDealer, { type: "approve" });
  assert.equal(approved.published, null);
  const published = updateDealer(approved, { type: "publish" });
  assert.deepEqual(published.published.vehicles, inventory);

  const edited = updateDealer(published, { type: "price-ceiling", value: "9000" });
  assert.equal(edited.approved, null);
  assert.equal(edited.published, published.published);
  assert.equal(updateDealer(edited, { type: "publish" }), edited);

  const secondApproval = updateDealer(edited, { type: "approve" });
  assert.deepEqual(updateDealer(secondApproval, { type: "publish" }).published.vehicles, [inventory[0]]);
});

test("a draft with no matching inventory cannot be approved", () => {
  const touring = updateDealer(initialDealer, { type: "vehicle-type", value: "Touring" });
  const empty = updateDealer(touring, { type: "price-ceiling", value: "9000" });
  assert.equal(updateDealer(empty, { type: "approve" }), empty);
});

test("the sample promotion includes only eligible trail inventory", () => {
  assert.deepEqual(eligibleOfferVehicles(inventory).map(vehicle => vehicle.id), ["switchback"]);
});
