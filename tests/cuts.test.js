import test from "node:test";
import assert from "node:assert/strict";
import {matchCut} from "../src/sections/cuts.js";

test("a pair keeps its geometry when navigated backwards", () => {
  for (const [a,b,shape] of [
    ["finquant","finsight","amount"],["finquant","lapchat","wire"],["legal","feedback","phrase"],
    ["feedback","vaaj","lens"],["chat","files","wire"],["flight","anime","print"],
  ]) {
    assert.equal(matchCut(a,b),shape);
    assert.equal(matchCut(b,a),shape);
  }
});
