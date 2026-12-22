import test from "node:test";
import assert from "node:assert/strict";

const moduleURL = new URL("../src/components/media-sound.js", import.meta.url);
let load = 0;

async function setup(t, { suspended = false, scene = null } = {}) {
  const contexts = [];
  const observers = [];
  class Observer {
    constructor(callback) {
      this.callback = callback;
      observers.push(this);
    }
    observe() {}
    disconnect() { this.disconnected = true; }
  }
  class AudioContext extends EventTarget {
    constructor() {
      super();
      this.state = suspended ? "suspended" : "running";
      this.sampleRate = 48000;
      this.currentTime = 0;
      this.closeCalls = 0;
      this.nodes = [];
      this.sources = [];
      contexts.push(this);
    }
    node() {
      const node = {
        connect: destination => {
          node.connected = true;
          return destination;
        },
        disconnect: () => { node.connected = false; },
      };
      this.nodes.push(node);
      return node;
    }
    createGain() {
      return Object.assign(this.node(), {
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
      });
    }
    createOscillator() {
      return this.source({ frequency: {} });
    }
    createBufferSource() {
      return this.source({});
    }
    source(fields) {
      const source = Object.assign(this.node(), fields, {
        start(at) { this.started = at; },
        stop(at) { this.ended = at; },
      });
      this.sources.push(source);
      return source;
    }
    createStereoPanner() {
      return Object.assign(this.node(), { pan: {} });
    }
    createBuffer(channels, length) {
      assert.equal(channels, 1);
      return { getChannelData: () => new Float32Array(length) };
    }
    resume() {
      return new Promise(resolve => {
        this.finishResume = () => {
          if (this.state !== "closed") this.state = "running";
          resolve();
        };
      });
    }
    close() {
      this.closeCalls++;
      this.state = "closed";
      return Promise.resolve();
    }
  }

  const state = { paused: false, hidden: false, dialog: null, media: [] };
  const globals = {
    window: { AudioContext },
    document: {
      documentElement: { hasAttribute: attribute => attribute === "data-paused" && state.paused },
      get hidden() { return state.hidden; },
      querySelector: selector => selector === "dialog:modal" ? state.dialog : scene,
      querySelectorAll: () => state.media,
    },
    IntersectionObserver: Observer,
    MutationObserver: Observer,
  };
  const descriptors = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  Object.assign(globalThis, globals);
  t.after(() => {
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const audio = await import(moduleURL.href + "?test=" + load++);
  return { audio, contexts, state, observers };
}

test("sound defaults off and blocking conditions schedule no cue", async t => {
  const { audio, contexts, state } = await setup(t);
  assert.equal(audio.getSiteSound().enabled, false);
  assert.equal(audio.playCue("paper"), false);
  audio.setSiteSound(true);
  for (const [key, blocked, restored] of [
    ["paused", true, false], ["hidden", true, false], ["dialog", {}, null],
    ["media", [{ paused: false, muted: true }], []],
  ]) {
    state[key] = blocked;
    assert.equal(audio.playCue("retry"), false, key);
    state[key] = restored;
  }
  assert.equal(audio.playCue("hover"), false);
  assert.equal(contexts.length, 0);
});

test("motif plays once and product voices use the shared stop", async t => {
  const { audio, contexts } = await setup(t);
  audio.setSiteSound(true);
  assert.equal(audio.playSiteMotif(), true);
  assert.deepEqual(contexts[0].sources.map(source => source.frequency.value), [293.665, 349.228, 329.628]);
  assert.equal(audio.playSiteMotif(), false);

  const staleEnd = contexts[0].sources.at(-1).onended;
  for (const [type, frequencies] of [
    ["paper", [undefined, 146.8325]], ["retry", [293.665]],
    ["reply", [329.628, 293.665]], ["recover", [undefined, 329.628, 293.665]],
  ]) {
    const previous = contexts.at(-1);
    assert.equal(audio.playCue(type), true);
    assert.equal(previous.closeCalls, 1);
    assert.ok(previous.nodes.every(node => !node.connected));
    assert.deepEqual(contexts.at(-1).sources.map(source => source.frequency?.value), frequencies);
  }
  staleEnd();
  assert.equal(contexts.at(-1).closeCalls, 0);

  assert.equal(audio.playCue("lost"), false);
  assert.equal(contexts.length, 5);
  assert.equal(contexts.at(-1).closeCalls, 1);
  audio.playCue("reply");
  contexts.at(-1).sources.at(-1).onended();
  assert.equal(contexts.at(-1).closeCalls, 1);
});

test("mute invalidates a pending resume and preserves screening preference identity", async t => {
  const { audio, contexts } = await setup(t, { suspended: true });
  const initial = audio.getSiteSound();
  audio.setSiteSound(true);
  const enabled = audio.getSiteSound();
  assert.notEqual(initial, enabled);
  audio.setSiteSound(true);
  assert.equal(audio.getSiteSound(), enabled);
  audio.playCue("retry");
  audio.setSiteSound(false);
  audio.setSiteSound(true);
  audio.playCue("reply");
  contexts[0].finishResume();
  contexts[1].finishResume();
  await Promise.resolve();
  assert.equal(contexts[0].sources.length, 0);
  assert.equal(contexts[0].closeCalls, 1);
  assert.equal(contexts[1].sources.length, 2);
  assert.equal(contexts[1].closeCalls, 0);
  audio.stopSiteMotif();
  audio.stopSiteMotif();
  assert.equal(contexts[1].closeCalls, 1);
});

test("scene exit and audio interruption release observers and voices once", async t => {
  const scene = { isConnected: true, hidden: false, parentElement: {} };
  const { audio, contexts, observers } = await setup(t, { scene });
  audio.setSiteSound(true);
  for (let count = 0; count < 50; count++) {
    audio.playCue("paper");
    const [visibility, changes] = observers.slice(-2);
    if (count % 3 === 0) visibility.callback([{ isIntersecting: false }]);
    else if (count % 3 === 1) {
      scene.hidden = true;
      changes.callback();
      scene.hidden = false;
    } else {
      contexts.at(-1).state = "interrupted";
      contexts.at(-1).dispatchEvent(new Event("statechange"));
    }
    assert.ok(visibility.disconnected && changes.disconnected);
    assert.equal(contexts.at(-1).closeCalls, 1);
  }
});

test("a browser unlock after the visual beat drops the stale sound", async t => {
  const { audio, contexts } = await setup(t, { suspended: true });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  audio.setSiteSound(true);
  assert.equal(audio.playCue("recover"), true);
  t.mock.timers.tick(180);
  contexts[0].finishResume();
  await Promise.resolve();
  assert.equal(contexts[0].closeCalls, 1);
  assert.equal(contexts[0].sources.length, 0);
});
