import test from "node:test";
import assert from "node:assert/strict";
import { finsightView, initialFinsight, updateFinsight } from "../src/products/finsight-model.js";

const step = (state, type, options) => updateFinsight(state, { type, ...options });
const connect = () => step(initialFinsight, "connect");
const sync = () => step(connect(), "sync");

test("a fresh or reset demo requires a connection and exposes no account data", () => {
  for (const type of ["sync", "rule", "hypothetical", "import", "ask"]) {
    assert.equal(step(initialFinsight, type, { merchant: true }), initialFinsight);
  }
  assert.equal(initialFinsight.connected, false);
  assert.deepEqual(initialFinsight.bank, []);
  assert.deepEqual(initialFinsight.posted, []);
  const connected = connect();
  assert.equal(finsightView(connected).postedTotal, 46);
  assert.equal(finsightView(connected).bankTotal, 46);
  assert.equal(step(connected, "import"), connected);
  assert.equal(step(connected, "connect"), connected);
});

test("sync adds TX-03 to bank spend, skips the repeated TX-01, and leaves postings intact", () => {
  const synced = sync();
  assert.deepEqual(synced.sync, { added: ["TX-03"], repeated: ["TX-01"] });
  assert.deepEqual(synced.bank.map(({ id }) => id), ["TX-01", "TX-02", "TX-03"]);
  assert.equal(finsightView(synced).bankTotal, 54);
  assert.equal(finsightView(synced).postedTotal, 46);
  const resynced = step(synced, "sync");
  assert.deepEqual(resynced.sync, { added: [], repeated: ["TX-01", "TX-03"] });
  assert.deepEqual(finsightView(resynced), finsightView(synced));
});

test("counting the repeat exposes $66 only as a hypothetical", () => {
  const synced = step(sync(), "rule", { merchant: true });
  const hypothetical = step(synced, "hypothetical");
  assert.equal(hypothetical.hypothetical, true);
  assert.equal(finsightView(hypothetical).hypotheticalTotal, 66);
  assert.equal(finsightView(hypothetical).bankTotal, 54);
  assert.equal(finsightView(hypothetical).postedTotal, 46);
  assert.equal(finsightView(hypothetical).pending[0].budget, "Books");
  const actual = step(hypothetical, "hypothetical");
  assert.equal(actual.hypothetical, false);
  assert.deepEqual(finsightView(actual), finsightView(synced));
});

for (const [merchant, budget] of [[false, "Shopping"], [true, "Books"]]) {
  test(`previews and posts only TX-03 to ${budget}, then explains the posted choice`, () => {
    const preview = step(sync(), "rule", { merchant });
    const view = finsightView(preview);
    assert.equal(view.postedTotal, 46);
    assert.deepEqual(view.pending.map(({ id, budget, amount }) => [id, budget, amount]), [["TX-03", budget, 8]]);
    assert.deepEqual(view.budgets, [
      { label: "Groceries", posted: 34, incoming: 0 },
      { label: "Shopping", posted: 12, incoming: merchant ? 0 : 8 },
      { label: "Books", posted: 0, incoming: merchant ? 8 : 0 },
    ]);
    assert.equal(step(preview, "ask"), preview);

    const posted = step(preview, "import");
    assert.equal(finsightView(posted).postedTotal, 54);
    assert.equal(finsightView(posted).bankTotal, 54);
    assert.deepEqual(finsightView(posted).pending, []);
    assert.deepEqual(finsightView(posted).budgets.map(({ posted }) => posted), merchant ? [34, 12, 8] : [34, 20, 0]);
    assert.equal(posted.posted.find((row) => row.id === "TX-01").budget, "Shopping");
    assert.equal(step(posted, "rule", { merchant: !merchant }), posted);

    const resynced = step(posted, "sync");
    const reimported = step(resynced, "import");
    assert.equal(reimported.event, "reimport");
    assert.equal(reimported.posted, posted.posted);
    assert.deepEqual(finsightView(reimported).pending, []);

    const insight = step(reimported, "ask");
    assert.deepEqual(finsightView(insight).insightExpense,
      { id: "TX-03", merchant: "Paper Moon", amount: 8, category: "Shopping", budget });
    assert.equal(finsightView(step(insight, "ask")).insightExpense, null);
    assert.deepEqual(initialFinsight.posted, []);
  });
}
