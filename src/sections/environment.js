import { passage } from "./terminator";
import { ignition } from "./mist";
import { rock } from "./nightSky";
import "./environment.css";

const { sin, cos, PI } = Math;
const unit = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => unit(x) ** 2 * (3 - 2 * unit(x));
function element(parent, tag, name) {
  const node = document.createElement(tag);
  node.className = name;
  parent.append(node);
  return node;
}

export function environment(ship, horizon) {
  const home = document.querySelector("#home");
  const eclipse = home.querySelector(".hero4-eclipse");
  const canopy = document.querySelector(".canopy");
  const eva = horizon.querySelector(".eva");

  const title = ignition(home);
  const windowView = passage();
  const abort = new AbortController();
  const on = (node, name, fn) =>
    node.addEventListener(name, fn, { signal: abort.signal, passive: true });
  const space = element(home.querySelector(".hero4-art"), "div", "solar-pass");
  const boulder = rock(292, 182);
  boulder.className = "near-miss";
  space.append(boulder);
  const flare = element(eclipse, "div", "solar-arc");
  const stars = element(home, "button", "sky-chart");
  stars.type = "button";
  stars.setAttribute("aria-label", "Reveal a constellation");
  stars.title = "Reveal a constellation";
  const chart = element(stars, "canvas", "star-links");
  chart.width = 500;
  chart.height = 260;
  const painter = chart.getContext("2d");
  const points = [
    [51, 135],
    [127, 61],
    [243, 130],
    [315, 94],
    [395, 172],
    [459, 68],
    [328, 219],
  ];
  const status = element(canopy, "div", "flight-status");
  const speed = element(canopy, "div", "flight-speed");
  const pulse = element(horizon, "div", "downlink");
  const visitor = element(horizon, "div", "visitor");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const enableWave = () => {
    eva.disabled = motion.matches || document.documentElement.hasAttribute("data-paused");
  };
  const pauseObserver = new MutationObserver(enableWave);
  pauseObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-paused"],
  });
  on(motion, "change", enableWave);
  enableWave();
  // Keep the compositor running the loops. Change tempo only at speed thresholds.
  const loops = new Set();
  for (const root of [horizon, ship, canopy]) {
    const collect = () => {
      for (const loop of root.getAnimations({ subtree: true })) {
        if (
          ["conduit", "ion", "freefall", "signal", "answer", "limb"].includes(loop.animationName) &&
          loop.timeline === document.timeline
        )
          loops.add(loop);
      }
    };
    collect();
    on(root, "animationstart", collect);
  }
  let previousRate;
  const forearm = element(eva, "i", "free-arm");
  const work = document.getElementById("projects");
  const jets = element(ship, "div", "jets");
  const dust = element(document.body, "canvas", "warp-streaks");
  dust.setAttribute("aria-hidden", "true");
  const ctx = dust.getContext("2d");
  const trails = Array.from({ length: 106 }, () => [Math.random() * PI * 2, Math.random()]);
  const comet = Array.from({ length: 3 }, () => element(space, "i", "meteor-streak"));
  const beam = element(document.body, "div", "guidance");
  beam.setAttribute("aria-hidden", "true");
  // All project heads and surfaces share the flight's sixth focal plane.
  const waypoints = new Map();
  ["#about", ".dealer41-diorama", ".trade41-track", ".research41-table", ".claims41-index"]
    .forEach((selector, index) => {
      const target = document.querySelector(selector);
      if (target) waypoints.set(target, index);
    });
  for (const target of document.querySelectorAll(".product-head,.theatre41"))
    waypoints.set(target, 5);
  const reflected = {
    finsight: "#ffc696", finquant: "#89e7d4", lapchat: "#b4df94",
    legal: "#ffdb9b", feedback: "#ffcc88", vaaj: "#9bbdff",
    fridge: "#bacc81", findash: "#f9ac88", flight: "#7dd7ff",
    files: "#ffb493", chat: "#8be4bf", anime: "#f0a9c7",
  };
  const colors = ["#ffcd9d", "#82dcff", "#94fbd4", "#ffd8a4", "#ff9965", "#bcbaff"];
  const positions = new Set();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries)
      if (e.isIntersecting) positions.add(e.target);
      else positions.delete(e.target);
  });
  for (const w of waypoints.keys()) io.observe(w);
  const state = {
    time: 0,
    dt: 0,
    cameraX: 0,
    cameraY: 0,
    velocity: 0,
    light: 1,
    idle: 0,
    focus: null,
    depth: 0,
  };
  let origin = scrollY,
    idleAt = 0,
    px = 0,
    py = 0,
    clock = 0,
    chartAt = -20,
    waveAt = -20,
    warpAt = -20,
    signalAt = -20,
    contactTime = 0;
  let message = "",
    display = "",
    lastSpeed = "",
    project = "",
    changed = -20;
  const seed = Math.random() * 14;
  const active = () => {
    idleAt = clock;
  };
  for (const key of ["scroll", "pointerdown", "keydown", "focusin"]) on(window, key, active);
  on(window, "pointermove", (e) => {
    active();
    px = e.clientX / innerWidth - 0.5;
    py = e.clientY / innerHeight - 0.5;
  });
  on(document.documentElement, "pointerleave", () => {
    px = 0;
    py = 0;
  });
  let inspecting=false, replayUntil=0;
  on(document,"pointerover", e=>{
    inspecting=e.pointerType==="mouse" && !!e.target.closest(".scope-view,.product-head,.frame41");
  });
  on(document.documentElement,"pointerleave",()=>{inspecting=false});
  on(document,"click",e=>{if(e.target.closest(".scope-replay"))replayUntil=clock+2.6});
  on(stars, "click", () => {
    chartAt = clock;
  });
  on(eva, "pointerenter", () => {
    waveAt = clock;
  });
  on(eva, "click", () => {
    waveAt = clock;
  });
  const tell = (text) => {
    message = text;
    signalAt = clock;
  };
  on(document, "click", (e) => {
    const link = e.target.closest("a");
    if (!link) return;
    if (link.matches(".monogram")) tell("SYS   /   " + (navigator.onLine ? "ONLINE" : "LOCAL"));
    if (link.matches(".shell4-footer a[href='#home']")) warpAt = clock;
    if (link.download !== undefined && link.hasAttribute("download")) tell("PDF REQUESTED");
  });
  on(document, "email-copied", () => tell("EMAIL COPIED"));
  function previewChart(age) {
    if (!painter || age > 6) return;
    painter.clearRect(0, 0, 500, 260);
    painter.strokeStyle = "#a7ddff";
    painter.lineWidth = 1.6;
    painter.globalAlpha = unit(5 - age);
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i],
        [a, b] = points[i === 6 ? 3 : Math.max(0, i - 1)];
      const f = smooth(age * 5 - i + 0.8);
      painter.beginPath();
      painter.moveTo(a, b);
      painter.lineTo(a + (x - a) * f, b + (y - b) * f);
      painter.stroke();
      if (f > 0.75 || i === 0) {
        painter.fillStyle = "#fff";
        painter.shadowBlur = 16;
        painter.shadowColor = "#85dcff";
        painter.beginPath();
        painter.arc(x, y, 4, 0, PI * 2);
        painter.fill();
        painter.shadowBlur = 0;
      }
    }
  }
  let painted=false;
  function travel(age) {
    if (!ctx || (!painted && age >= 1.2)) return;
    painted=age<1.2;
    if (dust.width !== innerWidth || dust.height !== innerHeight) {
      dust.width = innerWidth;
      dust.height = innerHeight;
    }
    ctx.resetTransform();
    ctx.clearRect(0, 0, dust.width, dust.height);
    if (age >= 1.2) return;
    ctx.translate(innerWidth / 2, innerHeight * 0.43);
    ctx.strokeStyle = "#afdeff";
    ctx.globalAlpha = 0.55 * sin((age * PI) / 1.2);
    for (const [angle, r] of trails) {
      const d = ((r + age * 1.15) % 1) ** 2 * innerWidth;
      ctx.beginPath();
      ctx.moveTo(cos(angle) * d, sin(angle) * d);
      ctx.lineTo(cos(angle) * d * 1.46, sin(angle) * d * 1.46);
      ctx.stroke();
    }
  }
  function advance(dt, launch, realDelta = dt) {
    clock += realDelta;
    state.clock = clock;
    state.inspection = inspecting || clock < replayUntil;
    const k = 1 - Math.exp(-dt * 7);
    state.idle = smooth((clock - idleAt - 20) / 3);
    const settling = scrollY > innerHeight * .9 && !horizon.hasAttribute("data-visible") && state.velocity < 45 && !state.inspection;
    state.reading = (state.reading || 0) + ((settling ? 1 : 0) - (state.reading || 0)) * (1-Math.exp(-dt * (settling ? 1.4 : 7)));
    state.dt = dt * (.84 - .49 * state.reading) * (1 - 0.48 * state.idle);
    state.time += state.dt;
    const time = state.time;
    state.cameraX += (px - state.cameraX) * k;
    state.cameraY += (py - state.cameraY) * k;
    const velocity = dt ? (scrollY - origin) / dt : 0;
    origin = scrollY;
    state.bank = (state.bank || 0) + (Math.tanh(velocity / 950) * 0.36 - (state.bank || 0)) * k;
    state.velocity += (Math.min(4400, Math.abs(velocity)) - state.velocity) * k;
    const thrust = unit(state.velocity / 1350);
    const rate = Math.round((state.dt / (dt || 1) + thrust * .32) * 10) / 10 || .84;
    if (rate !== previousRate) {
      previousRate = rate;
      for (const loop of loops) {
        if (loop.playState === "idle") loops.delete(loop);
        else loop.updatePlaybackRate?.(rate);
      }
    }
    state.sunrise = windowView.altitude();
    state.depth = launch;
    const miss = smooth((time - 4.5) / 3.1);
    state.miss=miss;
    const shadow = sin(miss * PI) ** 8 * smooth(1 - launch);
    state.light =
      (.78 + .22 * state.sunrise) * (1 - shadow * .68);
    state.occlusion = shadow;
    state.sunX = .86 + .09 * state.cameraX - .28 * state.sunrise;
    state.sunY = .46 - .19 * state.cameraY + .32 * state.sunrise;
    if (scrollY < innerHeight) {
      title.draw(clock);
      previewChart(clock - chartAt);
      const x = 18 + miss * 104,
        y = -10 + miss * 47;
      boulder.style.transform =
        "translate(" +
        x +
        "vw," +
        y +
        "vh) rotate(" +
        miss * 102 +
        "deg) scale(" +
        (0.05 + miss ** 3 * 1.6) +
        ")";
      boulder.style.opacity = unit(miss * 16) * unit((1 - miss) * 10);
      flare.style.transform =
        "scale(" + (1 + 0.16 * sin(time * 1.7)) + ") rotate(" + sin(time * 0.7) * 7 + "deg)";
      flare.style.opacity = 0.25 + 0.66 * (0.5 + 0.5 * sin(time * 1.18)) ** 3;
      comet.forEach((el, i) => {
        const u = unit((((time + seed) % 17) - i * 0.42) / 1.2);
        el.style.transform = "translate(" + -u * 32 + "vw," + u * 13 + "vw) rotate(-22deg)";
        el.style.opacity = sin(u * PI) * 0.9;
      });
    } else title.finish();
    travel(clock - warpAt);
    const location = work?.dataset.work;
    if (location !== project) {
      project = location;
      changed = clock;
    }
    state.focus = null;
    let distance = innerHeight * 0.45;
    for (const item of positions) {
      const rect = item.getBoundingClientRect(),
        index = waypoints.get(item);
      if (!rect.height) continue;
      const cy = (Math.max(0, rect.top) + Math.min(innerHeight, rect.bottom)) * .5;
      const d = Math.abs(cy - innerHeight * 0.53);
      if (d < distance) {
        distance = d;
        state.focus = {
          index,
          y: cy,
          x: rect.left + rect.width * 0.58,
          color: index === 5 ? reflected[item.dataset.selected || project] ?? colors[5] : colors[index],
          strength: smooth(1 - d / (innerHeight * 0.45)),
        };
      }
    }
    state.projectAge = clock - changed;
    windowView.draw(state);
    const checking = clock - signalAt;
    canopy.classList.toggle("observing", state.idle > 0.8);
    const label =
      checking > 3
        ? ""
        : message.startsWith("SYS") && checking < 1.5
          ? ["OPTICS", "GUIDANCE", "TELEMETRY"][Math.floor(checking * 2)]
          : message;
    if (label !== display) {
      status.textContent = display = label;
    }
    const reading = Math.round(state.velocity / 10) * 10 + " PX/S";
    if (reading !== lastSpeed) {
      speed.textContent = lastSpeed = reading;
    }
    pulse.style.opacity = message === "EMAIL COPIED" ? sin(unit(checking / 1.8) * PI) : 0;
    pulse.style.transform =
      "translate(0," +
      unit(checking / 1.8) * 100 +
      "px) scale(" +
      (0.4 + unit(checking / 1.8) * 2) +
      ")";
    if (horizon.hasAttribute("data-visible")) {
      contactTime += state.dt;
      const flight = unit((((contactTime + seed) % 54) - 16) / 9);
      visitor.style.opacity = sin(flight * PI) * 0.66;
      visitor.style.transform =
        "translate(" + flight * 100 + "vw," + -flight * 32 + "px) scale(" + (1 - flight * 0.6) + ")";
      const wave = unit((clock - waveAt) / 2);
      state.wave=sin(wave*PI);
      eva.style.setProperty("--wave", sin(wave * PI) * (48 + sin(wave * PI * 5) * 21) + "deg");
      horizon.style.setProperty("--rise", smooth(contactTime / 4) * 100 + "%");
    }
    state.burn = .045 + .21 * thrust + .68 * Math.max(0, Math.min(1,(Math.abs(velocity)-state.velocity)/680));
    jets.style.opacity = unit((state.velocity - Math.abs(velocity)) / 980);
    return state;
  }
  function guide(x, y, visible = true) {
    const a = visible && state.focus;
    if (!a || !a.index || innerWidth < 1000) {
      beam.style.opacity = 0;
      return;
    }
    const dx = a.x - x,
      dy = a.y - y;
    beam.style.backgroundPosition = 100 - ((state.time * 0.64) % 1) * 100 + "% 0,0 0";
    beam.style.color = a.color;
    beam.style.opacity = a.strength * .48 * (1 - state.reading);
    beam.style.transform =
      "translate(" +
      x +
      "px," +
      y +
      "px) rotate(" +
      Math.atan2(dy, dx) +
      "rad) scaleX(" +
      Math.hypot(dx, dy) / 100 +
      ")";
  }
  return {
    advance,
    guide,
    dispose() {
      pauseObserver.disconnect();
      for (const loop of loops) loop.updatePlaybackRate?.(1);
      abort.abort();
      io.disconnect();
      title.dispose();
      windowView.dispose();
      for (const node of [
        space,
        flare,
        stars,
        status,
        speed,
        pulse,
        visitor,
        forearm,
        jets,
        dust,
        beam,
      ])
        node.remove();
      canopy.classList.remove("observing");
    },
  };
}
