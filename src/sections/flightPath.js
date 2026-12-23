import { glass } from "../components/glass";
import { environment } from "./environment";
import { optics } from "./rings";
import { observeDrawings } from "../career41/observatory";
import { around, attitude, axis, docking, ease, flypast, occultation, orbit, passage, recoil } from "./flightMotion";
const { sin, cos, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;

export default function navigate() {
  const view = optics();
  const ship = document.createElement("div");
  ship.className = "flyby";
  ship.setAttribute("aria-hidden", "true");
  ship.appendChild(document.createElement("div")).className = "courier";
  document.body.append(ship);
  const horizon = document.querySelector(".expedition");
  let frame,
    previous,
    time = 0,
    bottomTime = 0,
    heading = 0;
  const horizontal = axis(), vertical = axis(), depth = axis(), yaw = axis();
  const dock = docking(), controls = attitude(), contact = recoil();
  let width, height, limit, lane, panorama, threshold;
  const world = environment(ship, horizon);
  const cockpit=glass(document.querySelector(".canopy"));
  let space,disposed=false,requested=false;
  function loadSpace(){
    if(requested||stopped()||matchMedia("(forced-colors: active)").matches)return;
    requested=true;
    Promise.all([import("./orbital"),import("./courier3d")]).then(([{orbital},{courier}])=>{
      if(!disposed)space=orbital(horizon,ship,courier);
    }).catch(e=>console.warn("3D flight unavailable, using still plates",e));
  }
  const station = horizon.querySelector(".outpost");
  const beacon = document.createElement("i");
  beacon.className = "approach-light";
  station.append(beacon);
  const seed = Math.random() * 2 * PI;
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stopped = () => document.hidden || reduced.matches || root.hasAttribute("data-paused");
  function measure() {
    width = root.clientWidth;
    height = innerHeight;
    limit = Math.max(1, root.scrollHeight - height);
    lane = passage(document.querySelector(".career41-role").getBoundingClientRect().left);
    panorama = horizon.offsetHeight;
    // The footer height varies with wrapping. Start when the port itself is visible.
    const top = horizon.getBoundingClientRect().top + scrollY;
    const clearance = Math.max(panorama * .48, panorama * .09 + station.offsetHeight * 1.48);
    threshold = Math.max(0, limit + height - top - clearance);
  }
  function tick(now) {
    if (stopped()) return;
    const realDelta = Math.min(.4, (now - previous) / 1000 || 0);
    const elapsed = Math.min(.05, realDelta);
    previous = now;

    const p = Math.min(1, Math.max(0, scrollY / limit));
    const launch = ease(scrollY / (height * 0.8));
    const state = world.advance(elapsed, launch, realDelta);
    // A deep link into a study needs the product first. Avoid shader compilation
    // for a distant ship until the camera returns to open space.
    if (!requested && state.clock > 1.7 && (launch < .85 || limit - scrollY < threshold + 550)) loadSpace();
    const dt = state.dt;
    time = state.time;
    drawings.draw(state);
    if (scrollY <= height + 12) view.draw(state);
    // Descend beside the contact links before crossing into the final panorama.
    const remaining = Math.max(0, limit - scrollY - threshold);
    const crossing = Math.max(1, panorama * .53);
    const descent = ease(1 - (remaining - crossing) / Math.min(height * 0.36, 300));
    const { approach, alignment, closure, capture } = dock(remaining, dt);
    const impulse = contact(capture, dt);
    const arrival = mix(ease(1 - remaining / crossing), 1, approach * descent);
    state.earth = descent;
    const narrow = width < 1100;
    const { span: margin } = lane;
    const phase = 4 * PI * ease((p - .065) / .87) + .29 * sin(time * .34);
    const arc = flypast(lane, width, phase, state.cameraX);
    const cruiseWeight = launch * (1 - descent);
    const behind = scrollY >= height * .82 && !horizon.hasAttribute("data-visible") && !descent;
    ship.style.zIndex = behind ? "-1" : "";
    let aimX = mix(
      width * ((narrow ? 0.55 : 0.64) + 0.25 * launch),
      mix(arc.x, width - lane.edge, descent),
      launch,
    );
    let aimY = height * mix(narrow ? 0.36 : 0.69, .51 + .22 * sin(phase) + .07 * state.cameraY, launch);
    aimY = mix(aimY, height * .93, descent);
    let span = mix(Math.min(width * .18, 218), margin * arc.depth, launch);
    const tangent = around(arc.angle, PI / 2);
    let angle = mix(-.45 + .13 * cos(time * .45), tangent + state.bank * .36, launch);
    if (state.focus && !descent) {
      const { y: target, strength } = state.focus;
      aimY = mix(aimY, target, strength * .34);
      span *= 1 + .10 * strength;
    }
    const emergence = ease((time-.55) / 2.25 + launch);
    aimY -= height * 0.18 * (1 - emergence);
    span *= 0.2 + 0.8 * emergence;
    if (horizon.hasAttribute("data-visible")) {
      const f = time * 0.32;
      station.style.transform =
        "translate3d(" +
        (5 + 16 * sin(f) - 1.45 * impulse) +
        "%," +
        (23 - 15 * cos(f)) +
        "%,0) rotate(" +
        6 * sin(f - 0.9) +
        "deg) scale(" +
        (0.96 + 0.07 * cos(f + 0.7)) +
        ")";
    }
    if (arrival > 0) {
      bottomTime += dt * arrival;
      const box = horizon.getBoundingClientRect();
      const airspace = Math.min(box.height, Math.max(box.height * .48, height - box.top));
      const a = orbit(bottomTime, width, airspace, seed);
      const b = orbit(bottomTime + 0.04, width, airspace, seed);
      let bearing = Math.atan2(b.y - a.y, b.x - a.x);
      a.y += box.top;
      if (approach > 0) {
        const mesh = horizon.hasAttribute("data-mesh");
        const port = (mesh ? station : beacon).getBoundingClientRect();
        const rotation = (6 * sin(time * 0.32 - 0.9) * PI) / 180;
        const scale = station.offsetWidth * (0.96 + 0.07 * cos(time * 0.32 + 0.7));
        // The rendered collar is 0.93 model units from centre at half-width scale.
        const distance = scale * ((mesh ? .465 : .02) + .235 + (1 - closure) * .46);
        a.x = mix(a.x, port.left + port.width / 2 + distance * cos(rotation), approach);
        a.y = mix(a.y, port.top + port.height / 2 + distance * sin(rotation), approach);
        a.size = mix(a.size, scale * 0.48, approach);
        bearing = mix(around(bearing, PI + rotation), PI + rotation, alignment);
      }
      aimX = mix(aimX, a.x, arrival);
      // A jump to a distant anchor can move the station several screens away.
      // Finish releasing near the limb, with a small arc as the ship turns.
      const limb = Math.min(a.y, height - a.size * .5);
      const clearance = Math.min(height - a.size * .5, box.top + box.height * .78);
      aimY = mix(aimY, mix(clearance, limb, ease((arrival - .46) / .54)), arrival);
      span = mix(span, a.size, arrival);
      // Blend the steering errors in the current ship frame across the ±π seam.
      angle = mix(around(angle, heading), around(bearing, heading), arrival);
    }
    station.style.setProperty("--extension", ease(closure * 2));
    beacon.style.opacity = arrival * (0.25 + 0.75 * capture);
    ship.style.setProperty("--running-light", narrow ? .26 * launch * (1 - arrival) : 0);
    ship.style.setProperty("--exposure", 0.81 + state.light * 0.28);
    const rate = 11 + 24 * closure;
    const lock = capture * descent;
    const center = horizontal.follow(aimX, dt, rate, width * 1.18, lock);
    const altitude = vertical.follow(aimY, dt, rate, height * 1.25, lock);
    const size = depth.follow(span, dt, rate, 460, lock);
    const target = around(angle, heading);
    heading = yaw.follow(target, dt, 8 + 16 * alignment, 3.4, lock, 15 + 30 * alignment);
    const turn = yaw.speed;
    state.turn = turn;
    Object.assign(state, controls(dt, heading, turn, horizontal.speed, vertical.speed, size, alignment, closure));
    // A fast scroll can move the ship into the gutter before yaw and scale settle.
    const across = Math.abs(cos(heading)), along = Math.abs(sin(heading));
    const insetX = size * (.52 * across + .29 * along) + 1;
    const insetY = size * (.52 * along + .29 * across) + 1;
    const x = Math.min(width - insetX, Math.max(insetX, center));
    const y = Math.min(height - insetY, Math.max(insetY, altitude));
    // Main drive responds to forward acceleration. Side jets handle transverse corrections.
    const cruise = mix(state.burn, .045, launch);
    state.burn = Math.min(1.9, cruise + .88 * Math.max(0, state.axial)) *
      (1 - .82 * approach) * (1 - closure);
    ship.style.setProperty("--burn", state.burn);
    ship.style.transform =
      "translate3d(" +
      x +
      "px," +
      y +
      "px,0) translate(-50%,-50%) rotate(" +
      heading +
      "rad) scale(" +
      size / 200 +
      ")";
    state.occluder = behind ? state.moon : null;
    ship.style.maskImage = occultation(state.occluder, x, y, size, 200, 64, heading, size / 200);
    world.guide(x, y, !ship.style.maskImage && (!behind || arc.crossing < .3));
    // Atmospheric extinction softens a distant silhouette under translucent captions.
    ship.style.opacity = (scrollY > height ? 1 : emergence) *
      (1 - cruiseWeight * arc.crossing * .65) * mix(narrow ? 1 - launch * .18 : 1, 1, arrival);
    cockpit.draw(state);
    if(space){
      try{space.draw(state,x,y,size,heading,turn,capture,alignment)}
      catch(error){console.warn("3D scene stopped",error);space.dispose();space=null}
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = undefined;
    if (!stopped()) {frame = requestAnimationFrame(tick)} else if(!document.hidden)space?.reset();
  }
  const observer = new ResizeObserver(measure);
  observer.observe(document.body);
  const pause = new MutationObserver(sync);
  pause.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  window.addEventListener("resize", measure);
  measure();
  sync();
  const nearby = new IntersectionObserver(
    (entries) => {
      if (entries.at(-1).isIntersecting) {
        horizon.dataset.ready = "";
        nearby.disconnect();
      }
    },
    { rootMargin: "720px" },
  );
  const visibility = new IntersectionObserver((entries) => {
    horizon.toggleAttribute("data-visible", entries.at(-1).isIntersecting);
  });
  nearby.observe(horizon);
  visibility.observe(horizon);
  ship.dataset.flying = "";
  const drawings = observeDrawings();
  return () => {
    cancelAnimationFrame(frame);
    disposed=true;space?.dispose();cockpit.dispose();
    view.dispose();
    ship.remove();
    beacon.remove();
    station.style.removeProperty("--extension");
    nearby.disconnect();
    visibility.disconnect();
    world.dispose();
    drawings.dispose();
    observer.disconnect();
    pause.disconnect();
    document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", sync);
    window.removeEventListener("resize", measure);
  };
}
