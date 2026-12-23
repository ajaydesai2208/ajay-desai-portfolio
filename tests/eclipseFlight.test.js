import test from "node:test";
import assert from "node:assert/strict";
import { flypast, occultation, passage } from "../src/sections/flightMotion.js";

test("the courier passes behind the page and resurfaces on both sides", () => {
  for (const [width,gutter] of [[390,23.4],[1440,120],[1920,360]]) {
    const lane = passage(gutter);
    const track = Array.from({length: 361}, (_,i) => flypast(lane,width,i*Math.PI/180,0));
    assert.ok(track[0].x > width-gutter && track[180].x < gutter);
    assert.ok(track[90].depth < track[0].depth && track[90].crossing > .99);
    assert.ok(Math.abs(track[0].x-track[360].x)<1e-6);
    for (let i=1;i<track.length;i++) {
      assert.ok(Math.abs(track[i].x-track[i-1].x)<width*.03);
      assert.ok(track[i].depth > .3 && track[i].depth <= 1);
    }
  }
});

test("moon clips both an unrotated viewport and the rotated fallback sprite", () => {
  const moon = {x:140,y:200,r:70};
  assert.equal(occultation(moon,400,350,50,210,210),"");
  assert.match(occultation(moon,100,200,50,210,210), /145px 105px, transparent 69.5px/);
  assert.match(occultation(moon,100,200,50,200,64,Math.PI/2,.5), /100px -48px, transparent 139.5px/);
});
