import test from "node:test";
import assert from "node:assert/strict";

const moduleURL = new URL("../src/components/media-sound.js", import.meta.url);
let load = 0;

async function setup(t, contextState = "running") {
  let now = 0;
  const contexts = [];
  const window = new EventTarget();
  const document = Object.assign(new EventTarget(), {
    hidden: false,
    paused: false,
    modal: null,
    media: [],
    documentElement: { hasAttribute: () => document.paused },
    querySelector: selector => selector === "dialog:modal" ? document.modal : null,
    querySelectorAll: () => document.media,
  });
  let observer;
  class MutationObserver {
    constructor(callback) { this.callback = callback; observer = this; }
    observe(target, options) { this.target = target; this.options = options; }
    disconnect() { this.disconnected = true; }
  }

  function node(fields) {
    return Object.assign({
      connect(destination) { this.connected = true; return destination; },
      disconnect() { this.connected = false; },
    }, fields);
  }

  window.AudioContext = class extends EventTarget {
    state = contextState;
    currentTime = 0;
    sampleRate = 8000;
    sources = [];
    closed = 0;
    constructor() { super(); contexts.push(this); }
    createGain() {
      return node({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } });
    }
    createBuffer(_, length) {
      return { getChannelData: () => new Float32Array(length) };
    }
    createOscillator() { return this.createBufferSource({ frequency: {} }); }
    createBufferSource(fields) {
      const source = node({
        ...fields,
        start() {},
        stop(at) { this.cancelled = at === undefined; },
      });
      this.sources.push(source);
      return source;
    }
    resume() { return Promise.resolve(); }
    close() { this.closed++; this.state = "closed"; return Promise.resolve(); }
  };

  const globals = { window, document, MutationObserver, performance: { now: () => now } };
  for (const [name, value] of Object.entries(globals)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    });
  }

  const audio = await import(moduleURL.href + "?journey=" + load++);
  const cleanup = audio.bindJourneySound();
  t.after(cleanup);
  return {
    audio, cleanup, contexts, document, window, observer,
    beat(detail, at = now) {
      now = at;
      window.dispatchEvent(Object.assign(new Event("journey-beat"), { detail }));
    },
  };
}

test("journey requires consent, recognizes named beats and drops cooldown crossings", async t => {
  const { audio, beat, contexts } = await setup(t);
  beat("photo");
  assert.equal(contexts.length, 0);
  audio.setSiteSound(true);
  const [context] = contexts;
  assert.equal(context.sources.length, 0);
  beat("constructor");
  beat("photo");
  assert.deepEqual(context.sources.map(source => source.frequency?.value), [undefined, 293.665]);
  context.sources.at(-1).onended();
  beat("dealer", 999);
  assert.equal(context.sources.length, 2);
  beat("photo", 1000);
  assert.equal(context.sources.length, 2);
  beat("horizon", 1001);
  assert.deepEqual(context.sources.slice(2).map(source => source.frequency?.value),
    [undefined, 293.665, 349.228, 329.628]);
  assert.equal(contexts.length, 1);
});

test("paused, hidden, and competing media block new cues and stop sounding cues", async t => {
  const { audio, beat, contexts, document, observer } = await setup(t);
  audio.setSiteSound(true);
  const [context] = contexts;
  for (const [beatName, block, notify, restore] of [
    ["photo", () => { document.paused = true; }, observer.callback, () => { document.paused = false; }],
    ["dealer", () => { document.hidden = true; }, () => document.dispatchEvent(new Event("visibilitychange")),
      () => { document.hidden = false; }],
    ["trade", () => { document.media = [{ paused: false, muted: true }]; },
      () => document.dispatchEvent(new Event("play")), () => { document.media = []; }],
  ]) {
    const before = context.sources.length;
    block();
    beat(beatName, before * 1000);
    assert.equal(context.sources.length, before);
    restore();
    beat(beatName);
    assert.equal(context.sources.length, before + 2);
    block();
    notify();
    assert.ok(context.sources.slice(before).every(source => source.cancelled && !source.connected));
    restore();
  }
  document.modal = { className: "film" };
  beat("horizon", 10000);
  assert.equal(context.sources.length, 6);
});

test("opening a picker or case modal stops a cue and blocks crossings until closed", async t => {
  const { audio, beat, contexts, document, observer } = await setup(t);
  audio.setSiteSound(true);
  const [context] = contexts;
  beat("photo");

  assert.equal(observer.target, document.documentElement);
  assert.equal(observer.options.subtree, true);
  assert.ok(observer.options.attributeFilter.includes("open"));
  for (const [className, nextBeat, time] of [
    ["library41", "dealer", 1000],
    ["story42", "trade", 2000],
  ]) {
    const sources = context.sources.slice(-2);
    document.modal = { className };
    observer.callback();
    assert.ok(sources.every(source => source.cancelled && !source.connected), className);
    const count = context.sources.length;
    beat(nextBeat, time);
    assert.equal(context.sources.length, count, className);
    document.modal = null;
    observer.callback();
    assert.equal(context.sources.length, count, "closing must not replay a blocked cue");
    beat(nextBeat);
    assert.equal(context.sources.length, count + 2);
  }
});

test("journey yields to action audio and releases the shared context on mute and teardown", async t => {
  const { audio, beat, cleanup, contexts, observer } = await setup(t);
  audio.setSiteSound(true);
  const [context] = contexts;
  assert.equal(audio.playCue("retry"), true);
  beat("photo");
  assert.equal(context.sources.length, 1);
  context.sources[0].onended();
  beat("photo");
  const journey = context.sources.slice(1);
  audio.playCue("reply");
  assert.ok(journey.every(source => source.cancelled && !source.connected));
  assert.deepEqual(context.sources.slice(3).map(source => source.frequency.value), [329.628, 293.665]);
  audio.setSiteSound(false);
  assert.equal(context.closed, 1);
  assert.ok(context.sources.every(source => source.cancelled && !source.connected));
  beat("dealer", 1000);
  assert.equal(contexts.length, 1);

  audio.setSiteSound(true);
  beat("dealer");
  cleanup();
  cleanup();
  beat("trade", 2000);
  assert.equal(contexts[1].sources.length, 2);
  assert.equal(contexts[1].closed, 1);
  assert.equal(observer.disconnected, true);
});

test("delayed unlock, playback interruption and page transitions leave no deferred sound", async t => {
  const { audio, beat, contexts, window } = await setup(t, "suspended");
  audio.setSiteSound(true);
  const [context] = contexts;
  beat("photo");
  context.state = "running";
  context.dispatchEvent(new Event("statechange"));
  assert.equal(context.sources.length, 0);
  beat("dealer");
  context.state = "interrupted";
  context.dispatchEvent(new Event("statechange"));
  assert.ok(context.sources.every(source => source.cancelled && !source.connected));
  beat("trade", 1000);
  context.state = "running";
  window.dispatchEvent(new Event("pagehide"));
  beat("research", 2000);
  assert.equal(context.sources.length, 2);
  window.dispatchEvent(new Event("pageshow"));
  assert.equal(context.sources.length, 2);
  beat("claims");
  assert.equal(context.sources.length, 4);
});
