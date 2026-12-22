import { journeyCues } from "./journey-sound.js";

let siteSound = { enabled: false };
let activeCue;
let heardMotif = false;
let journeyBinding;
let journeyContext;

const D4 = 293.665;
const F4 = 349.228;
const E4 = 329.628;
const motifNotes = { D: D4, F: F4, E: E4 };
const cues = new Set(["paper", "retry", "reply", "recover"]);

export function getSiteSound() {
  return siteSound;
}

export function setSiteSound(enabled) {
  if (siteSound.enabled === enabled) return;
  siteSound = { enabled };
  if (enabled && journeyBinding) unlockJourney();
  if (!enabled) {
    stopSiteMotif();
    releaseJourney();
  }
}

export function stopSiteMotif() {
  activeCue?.stop();
}

export function pauseOtherMedia(keep) {
  for (const media of document.querySelectorAll("video, audio")) {
    if (media !== keep && !media.paused) media.pause();
  }
}

function canPlay() {
  return siteSound.enabled && !document.hidden &&
    !document.documentElement.hasAttribute("data-paused") &&
    !document.querySelector("dialog:modal") &&
    [...document.querySelectorAll("video, audio")].every(media => media.paused);
}

function createContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  try {
    return new AudioContext();
  } catch {
    return undefined;
  }
}

function closeContext(context) {
  if (context && context.state !== "closed") {
    context.close().catch(error => console.warn("Could not close site audio", error));
  }
}

function unlockJourney() {
  if (journeyContext && journeyContext.state !== "closed") return;
  journeyContext = createContext();
  if (journeyContext?.state === "suspended") {
    // Unlock during the sound switch gesture. No audio is scheduled here.
    journeyContext.resume().catch(() => {});
  }
}

function releaseJourney() {
  const context = journeyContext;
  journeyContext = undefined;
  closeContext(context);
}

function play(type, journey) {
  if (!canPlay() || (journey && (activeCue || journeyContext?.state !== "running"))) return false;

  stopSiteMotif();
  const reusable = journeyContext?.state === "running" || journeyContext?.state === "suspended";
  const context = reusable ? journeyContext : createContext();
  if (!context) return false;
  const shared = context === journeyContext;

  const bus = context.createGain();
  bus.gain.value = 0.045;
  const nodes = [bus];
  const sources = [];
  const scene = !journey && type !== "motif" && document.querySelector(".frame41:not([hidden])");
  let visibility;
  let changes;
  let resumeDeadline;
  let lastSource;
  let endTime = 0;
  const owner = { stop };
  activeCue = owner;

  function stop() {
    if (activeCue !== owner) return;
    activeCue = undefined;
    clearTimeout(resumeDeadline);
    visibility?.disconnect();
    changes?.disconnect();
    if (lastSource) lastSource.onended = null;
    for (const node of nodes) node.disconnect();
    if (shared) for (const source of sources) source.stop();
    context.removeEventListener("statechange", interrupted);
    if (!shared) closeContext(context);
  }

  function interrupted() {
    if (lastSource && context.state !== "running") stop();
  }
  context.addEventListener("statechange", interrupted);

  if (scene) {
    visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stop();
    });
    visibility.observe(scene);
    changes = new MutationObserver(() => {
      if (!scene.isConnected || scene.hidden) stop();
    });
    changes.observe(scene, { attributes: true, attributeFilter: ["hidden"] });
    changes.observe(scene.parentElement, { childList: true });
  }

  function schedule() {
    if (activeCue !== owner) return;
    clearTimeout(resumeDeadline);
    if (!canPlay() || context.state !== "running" || (scene && (scene.hidden || !scene.isConnected))) {
      stop();
      return;
    }

    bus.connect(context.destination);
    const start = context.currentTime + 0.01;
    function voice(source, offset, duration, level, destination = bus) {
      const envelope = context.createGain();
      const at = start + offset;
      const end = at + duration;
      nodes.push(source, envelope);
      sources.push(source);
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.exponentialRampToValueAtTime(level, at + 0.007);
      envelope.gain.exponentialRampToValueAtTime(0.0001, end);
      source.connect(envelope).connect(destination);
      source.start(at);
      source.stop(end);
      if (end >= endTime) {
        endTime = end;
        lastSource = source;
      }
    }

    function tone(frequency, offset, duration, level, destination) {
      const source = context.createOscillator();
      source.type = "triangle";
      source.frequency.value = frequency;
      voice(source, offset, duration, level, destination);
    }

    function paper(duration, level) {
      const buffer = context.createBuffer(1, Math.ceil(duration * context.sampleRate), context.sampleRate);
      const samples = buffer.getChannelData(0);
      let seed = 71;
      let smoothed = 0;
      for (let index = 0; index < samples.length; index++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        smoothed += 0.17 * (noise - smoothed);
        samples[index] = 0.35 * noise + 0.65 * smoothed;
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      voice(source, 0, duration, level);
    }

    function spatial(pan) {
      if (!context.createStereoPanner) return bus;
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      panner.connect(bus);
      nodes.push(panner);
      return panner;
    }

    if (journey) {
      paper(...journey.paper);
      for (const [note, offset, duration, level] of journey.notes) {
        tone(motifNotes[note], offset, duration, level);
      }
    } else switch (type) {
      case "motif":
        [D4, F4, E4].forEach((frequency, index) => tone(frequency, index * 0.105, 0.18, 1));
        heardMotif = true;
        break;
      case "paper":
        paper(0.15, 0.65);
        tone(D4 / 2, 0.045, 0.09, 0.35);
        break;
      case "retry":
        tone(D4, 0, 0.105, 0.55, spatial(0.23));
        break;
      case "reply": {
        const destination = spatial(-0.23);
        tone(E4, 0, 0.09, 0.44, destination);
        tone(D4, 0.065, 0.135, 0.62, destination);
        break;
      }
      case "recover":
        paper(0.075, 0.38);
        tone(E4, 0.03, 0.09, 0.36);
        tone(D4, 0.09, 0.145, 0.56);
        break;
    }
    lastSource.onended = stop;
  }

  if (context.state === "running") {
    schedule();
  } else {
    // A delayed browser unlock must not replay the result after its visual beat.
    resumeDeadline = setTimeout(stop, 180);
    context.resume().then(schedule).catch(stop);
  }
  return true;
}

export function playSiteMotif() {
  return !heardMotif && play("motif");
}

export function playCue(type) {
  if (type === "lost") {
    stopSiteMotif();
    return false;
  }
  return cues.has(type) && play(type);
}

export function bindJourneySound() {
  journeyBinding?.();
  const listeners = new AbortController();
  const { signal } = listeners;
  const heard = new Set();
  let readyAt = 0;
  let pageActive = true;

  function beat({ detail }) {
    const cue = journeyCues.get(detail);
    const now = performance.now();
    if (!pageActive || !cue || now < readyAt || heard.has(detail)) return;
    if (play(detail, cue)) {
      heard.add(detail);
      readyAt = now + 1000;
    }
  }

  function stopBlocked() {
    if (activeCue && !canPlay()) stopSiteMotif();
  }

  const blockers = new MutationObserver(stopBlocked);
  blockers.observe(document.documentElement, {
    subtree: true,
    attributeFilter: ["data-paused", "open"],
  });
  window.addEventListener("journey-beat", beat, { signal });
  document.addEventListener("play", stopBlocked, { capture: true, signal });
  document.addEventListener("visibilitychange", stopBlocked, { signal });
  window.addEventListener("pagehide", () => {
    pageActive = false;
    stopSiteMotif();
  }, { signal });
  window.addEventListener("pageshow", () => { pageActive = true; }, { signal });

  function cleanup() {
    if (journeyBinding !== cleanup) return;
    journeyBinding = undefined;
    listeners.abort();
    blockers.disconnect();
    stopSiteMotif();
    releaseJourney();
  }

  journeyBinding = cleanup;
  if (siteSound.enabled) unlockJourney();
  return cleanup;
}
