import assert from "node:assert/strict";
import test from "node:test";
import { initialFlight, itinerary } from "../src/products/route/flight-model.js";
import { initialMail, mailStep } from "../src/products/route/mail-model.js";
import { initialTerminal, terminalStep } from "../src/products/route/terminal-model.js";

const derive = (state, option = "direct") => {
  const { elapsed, features } = itinerary(state, option);
  return [elapsed, ...features.slice(7, 9).map(([, value]) => value)];
};

test("flight compares elapsed times with the independent source clock features", () => {
  assert.deepEqual(derive(initialFlight), [230, 4, 10]);
  assert.deepEqual(derive(initialFlight, "connecting"), [350, 6, 10]);
  assert.deepEqual(derive({ ...initialFlight, departure: "2027-06-18T10:45" }), [140, 3, 40]);
  assert.deepEqual(derive({
    ...initialFlight, departure: "2027-06-18T23:45", direct: "2027-06-19T01:10",
  }), [85, 22, 35]);
});

test("flight validates each arrival independently and recovers from invalid routes", () => {
  const badArrival = { ...initialFlight, direct: "2027-06-18T08:00" };
  assert.match(itinerary(badArrival, "direct").error, /after departure/);
  assert.equal(itinerary(badArrival, "connecting").elapsed, 350);
  assert.match(itinerary({ ...initialFlight, direct: "2027-02-30T12:00" }, "direct").error, /Enter/);
  assert.match(itinerary({ ...initialFlight, to: "New Delhi" }, "direct").error, /different airports/);
  assert.equal(itinerary({ ...badArrival, direct: initialFlight.direct }, "direct").elapsed, 230);
});

test("flight encodes all 29 ordered features and preserves zero-flag source quirks", () => {
  const { features } = itinerary({ ...initialFlight, from: "Mumbai", to: "New Delhi", airline: "Air Asia", stops: 4 }, "connecting");
  assert.equal(features.length, 29);
  assert.deepEqual(features.slice(0, 9).map(([, value]) => value), [4, 18, 6, 9, 15, 15, 5, 6, 10]);
  assert.ok(features.slice(9, 20).every(([, value]) => value === 0));
  assert.deepEqual(features.slice(20, 24).filter(([, value]) => value), [["Source_Mumbai", 1]]);
  assert.deepEqual(features.slice(24), [
    ["Destination_Cochin", 0], ["Destination_Delhi", 0], ["Destination_Hyderabad", 0],
    ["Destination_Kolkata", 0], ["Destination_New Delhi", 0],
  ]);
});

const choose = (state, filename) => mailStep(state, { type: "choose", filename });
const schedule = (state, date, recipient = "maya@example.test") => mailStep(state, { type: "schedule", recipient, date });
const advance = (state, sameDay = false) => mailStep(state, { type: "advance", sameDay });

test("mail rejects the clip, recovers with notes.PDF and delivers one mock attachment", () => {
  const invalid = schedule(choose(initialMail, "clip.mp4"), "2027-05-13");
  assert.match(invalid.error, /supported/);
  assert.equal(invalid.letter, null);
  const ready = choose(invalid, "notes.PDF");
  assert.equal(ready.error, "");
  const queued = schedule(ready, "2027-05-13");
  assert.equal(queued.letter.delivered, false);
  assert.equal(advance(queued, true).letter, queued.letter);
  const arrived = advance(queued);
  assert.deepEqual(arrived.letter, {
    recipient: "maya@example.test", filename: "notes.PDF", date: "2027-05-13", delivered: true,
  });
  assert.equal(advance(arrived).letter, arrived.letter);
  assert.equal(schedule(arrived, "2027-05-15"), arrived);
  assert.equal(initialMail.day, "2027-05-12");
  assert.equal(initialMail.letter, null);
});

test("mail checks schedule boundaries, fictional addresses and same-day dispatch", () => {
  const ready = choose(initialMail, "notes.PDF");
  assert.match(schedule(ready, "2027-05-11").error, /today or a future date/);
  assert.match(schedule(ready, "2027-05-32").error, /today or a future date/);
  assert.match(schedule(ready, initialMail.day, "invalid@example.invalid").error, /example\.test/);
  const queued = schedule(ready, initialMail.day);
  const arrived = advance(queued, true);
  assert.equal(arrived.day, initialMail.day);
  assert.equal(arrived.letter.delivered, true);
});

const step = (state, type, text) => terminalStep(state, { type, text });
const start = () => step(initialTerminal, "start");
const connect = () => step(start(), "connect");
const incoming = (state, side) => state[side].filter(({ who }) => who !== (side === "client" ? "Riley" : "Sam"));

test("terminal listens before connect and gates the client on its blocking receive", () => {
  assert.equal(step(initialTerminal, "connect"), initialTerminal);
  assert.equal(step(initialTerminal, "client", "Ready?"), initialTerminal);
  const listening = start();
  assert.equal(listening.phase, "listening");
  assert.equal(step(listening, "server", "Ready."), listening);
  const waiting = step(connect(), "client", "Ready?");
  assert.equal(waiting.phase, "waiting");
  assert.deepEqual(incoming(waiting, "server"), [{ id: 0, who: "Riley", message: "Ready?", time: "2027-06-18 10:42:00" }]);
  assert.equal(step(waiting, "client", "second"), waiting);
  const replied = step(waiting, "server", "Ready.");
  assert.equal(replied.phase, "prompt");
  assert.deepEqual(incoming(replied, "client"), [{ id: 1, who: "Sam", message: "Ready.", time: "2027-06-18 10:42:01" }]);
});

test("terminal consumes an early server line when the client next receives", () => {
  const early = step(connect(), "server", "Ready.");
  assert.equal(incoming(early, "client").length, 0);
  const received = step(early, "client", "Ready?");
  assert.equal(received.phase, "prompt");
  assert.equal(received.pending.length, 0);
  assert.equal(incoming(received, "client")[0].message, "Ready.");
});

test("terminal bye clears the client, with server and client exit paths kept distinct", () => {
  const waiting = step(connect(), "client", "Ready?");
  const serverClosed = step(waiting, "server", "bye");
  assert.equal(serverClosed.phase, "closed");
  assert.equal(serverClosed.exit, "server");
  assert.equal(incoming(serverClosed, "server").length, 1);
  assert.equal(incoming(serverClosed, "client").length, 0);
  const clientClosed = step(connect(), "client", "BYE");
  assert.equal(clientClosed.phase, "closed");
  assert.equal(clientClosed.exit, "client");
  assert.deepEqual(clientClosed.client, []);
  assert.deepEqual(clientClosed.server, []);
  assert.deepEqual(step(clientClosed, "start"), start());
  const beforeReceive = step(connect(), "server", "bye");
  assert.equal(beforeReceive.phase, "server-exited");
  assert.equal(step(beforeReceive, "client", "Ready?").phase, "closed");
});
