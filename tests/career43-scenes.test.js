import test from "node:test";
import assert from "node:assert/strict";
import { applyFill, filledPosition, sampleFill, retrieveReview, filingRows, lookupFiling, claimId } from "../src/career41/roleScenes.js";

test("replaying the same fill ID does not book another position change", () => {
  assert.equal(filledPosition([]), 120);
  const applied = applyFill([], sampleFill);
  assert.equal(filledPosition(applied), 160);
  const replayed = applyFill(applied, { ...sampleFill });
  assert.equal(replayed, applied);
  assert.equal(filledPosition(replayed), 160);
  assert.equal(filledPosition(applyFill(replayed, { id: "KITE-F02", units: -15 })), 145);
});

test("the deadline loses its evidence and citation when the memo is removed", () => {
  const supported = retrieveReview("deadline", true);
  assert.equal(supported.source, supported.memo.id);
  assert.match(supported.memo.evidence, /within 90 days/);
  assert.deepEqual(retrieveReview("deadline", false), {
    memo: null, source: null, answer: "The available memos do not support an answer.",
  });
  const related = retrieveReview("waiver", true);
  assert.equal(related.memo, supported.memo);
  assert.equal(related.source, null);
  assert.deepEqual(retrieveReview("deadline", true), supported);
});

test("scan and index find the same row in one synthetic filing order", () => {
  const scan = lookupFiling("scan", claimId);
  const direct = lookupFiling("index", claimId);
  assert.equal(filingRows.length, 24);
  assert.equal(new Set(filingRows.map(row => row.id)).size, 24);
  assert.deepEqual(scan.visited, filingRows.slice(0, 19));
  assert.equal(scan.visited.at(-1), direct.match);
  assert.equal(direct.match.page, 24);
  assert.deepEqual(direct.visited, [scan.match]);
  assert.deepEqual(lookupFiling("scan", "missing"), { visited: filingRows, match: undefined });
  assert.deepEqual(lookupFiling("index", "missing"), { visited: [], match: undefined });
});
