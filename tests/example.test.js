import { test } from "node:test";
import assert from "node:assert/strict";
import { initialFinsight, reconciliationExample } from "../src/products/finsight-model.js";

test("worked example pairs the same ID without affecting the disconnected account", () => {
  const example = reconciliationExample();
  assert.equal(example.repeat, "TX-01");
  assert.equal(example.expense.id, example.repeat);
  assert.equal(example.expense.amount, 12);
  assert.equal(example.postedTotal, 46);
  assert.equal(example.bankTotal, 54);
  assert.equal(example.hypotheticalTotal, 66);
  assert.equal(example.pending[0].amount, 8);
  assert.equal(initialFinsight.connected, false);
  assert.deepEqual(initialFinsight.posted, []);
  assert.deepEqual(initialFinsight.bank, []);
});
