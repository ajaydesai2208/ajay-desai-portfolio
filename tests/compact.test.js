import assert from "node:assert/strict";
import test from "node:test";
import {
  animeOrder, chatStart, chatStep, checkFilename, departures, fileSamples,
  fileTypes, flightInputs, monthlyRevenue, recipeSample, revenueFit,
} from "../src/compact/fixtures.js";

test("recipe fixtures order dated ingredients first and restore the unfiltered response", () => {
  const unfiltered = recipeSample(false);
  assert.deepEqual(unfiltered.ingredients.map(({ name }) => name), ["Chickpeas", "Spinach", "Cheese"]);
  assert.equal(unfiltered.ingredients[2].expiry, null);
  assert.deepEqual(unfiltered.recipes, ["Chickpea Bowl", "Spinach Gratin"]);
  assert.deepEqual(recipeSample(true).recipes, ["Chickpea Bowl"]);
  assert.deepEqual(recipeSample(false), unfiltered);
});

test("monthly observations fit and project over consecutive month indices", () => {
  const base = monthlyRevenue();
  const baseline = revenueFit(base);
  assert.deepEqual(baseline.fitted, base);
  assert.equal(baseline.projected[0], 16200);
  assert.equal(baseline.projected[11], 17300);

  const adjusted = monthlyRevenue(true);
  assert.deepEqual(adjusted.slice(0, -1), base.slice(0, -1));
  assert.equal(adjusted[11], 16880);
  const refit = revenueFit(adjusted);
  assert.equal(refit.slope, 130);
  assert.equal(refit.intercept, 14900);
  assert.equal(refit.fitted[11], 16330);
  assert.equal(refit.projected[0], 16460);
  assert.notEqual(refit.fitted[11], adjusted[11]);
  assert.deepEqual(monthlyRevenue(), base);
});

test("the fit rounds its coefficients and predictions to source precision", () => {
  assert.deepEqual(revenueFit([10, 11, 11, 13]), {
    slope: 0.9,
    intercept: 9.9,
    fitted: [9.9, 10.8, 11.7, 12.6],
    projected: [13.5, 14.4, 15.3, 16.2],
  });
});

test("changing stops and departure updates independent flight inputs", () => {
  const direct = flightInputs(0, departures[0]);
  assert.deepEqual(direct, {
    stops: 0, departureHour: 9, departureMinute: 15, arrivalHour: 13, arrivalMinute: 5,
    hourDifference: 4, minuteDifference: 10,
  });
  assert.deepEqual(flightInputs(1, departures[0]), { ...direct, stops: 1 });
  assert.deepEqual(flightInputs(1, departures[1]), {
    stops: 1, departureHour: 10, departureMinute: 45, arrivalHour: 13, arrivalMinute: 5,
    hourDifference: 3, minuteDifference: 40,
  });
});

test("both file samples use one lowercased filename check", () => {
  assert.deepEqual(fileTypes, ["pdf", "doc", "docx", "txt", "md", "json"]);
  const [notes, clip] = fileSamples;
  assert.deepEqual(checkFilename(notes), { extension: "pdf", accepted: true });
  assert.deepEqual(checkFilename(clip), { extension: "mp4", accepted: false });
  assert.deepEqual(checkFilename(notes), checkFilename("test.pdf"));
});

test("chat requires a connection, two separate exchanges and supports disconnect", () => {
  assert.equal(chatStep(chatStart, "exchange"), chatStart);
  const connected = chatStep(chatStart, "connect");
  assert.deepEqual(connected, { connected: true, turn: 0 });
  const request = chatStep(connected, "exchange");
  assert.deepEqual(request, { connected: true, turn: 1 });
  const reply = chatStep(request, "exchange");
  assert.deepEqual(reply, { connected: true, turn: 2 });
  assert.equal(chatStep(reply, "exchange"), reply);
  const closed = chatStep(reply, "disconnect");
  assert.deepEqual(closed, { connected: false, turn: 2 });
  assert.equal(chatStep(closed, "exchange"), closed);
  assert.deepEqual(chatStep(closed, "connect"), connected);
});

test("chat can also disconnect before the server replies", () => {
  const request = chatStep(chatStep(chatStart, "connect"), "exchange");
  const closed = chatStep(request, "disconnect");
  assert.deepEqual(chatStep(closed, "exchange"), { connected: false, turn: 1 });
});

test("anime sort moves the same titles, retains ties and restores the original rank", () => {
  const original = animeOrder("rank");
  const ids = (order) => animeOrder(order).map(({ id }) => id);
  assert.deepEqual(ids("rank"), ["a", "b", "c"]);
  assert.deepEqual(ids("episodes"), ["b", "a", "c"]);
  assert.deepEqual(ids("members"), ["c", "a", "b"]);
  assert.deepEqual(animeOrder("rank"), original);
  assert.equal(animeOrder("members")[0], original[2]);
});
