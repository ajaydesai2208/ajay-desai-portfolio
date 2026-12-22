import test from "node:test";
import assert from "node:assert/strict";
import { claimId, claimRows, lookupClaim, openingPosition, positionFor, reviewMemo, reviewQuestions, trades } from "../src/career41/roleScenes.js";

test("sample buy and sell fills adjust the same opening position", () => {
  assert.equal(positionFor("buy"), 160);
  assert.equal(positionFor("sell"), 95);
  assert.equal(positionFor("sell") - trades.sell.units, openingPosition);
});

test("only the deadline question points to supporting words in the memo", () => {
  assert.equal(reviewQuestions.deadline.source, reviewMemo.id);
  assert.match(reviewMemo.evidence, /90 days/);
  assert.equal(reviewQuestions.waiver.source, null);
});

test("a lookup finds the same ledger row through different paths", () => {
  const scan = lookupClaim("scan", claimId);
  const indexed = lookupClaim("index", claimId);
  assert.equal(scan.match, indexed.match);
  assert.equal(indexed.match.page, 24);
  assert.deepEqual(scan.visited.map(row => row.id), ["CL–02", "CL–04", "CL–08"]);
  assert.deepEqual(indexed.visited, [indexed.match]);
});

test("a missing claim exhausts the scan and returns no index entry", () => {
  assert.deepEqual(lookupClaim("scan", "CL–99"), { visited: claimRows, match: undefined });
  assert.deepEqual(lookupClaim("index", "CL–99"), { visited: [], match: undefined });
});
