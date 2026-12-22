const SVG = "http://www.w3.org/2000/svg";
const roofCorners = [[171, 228], [341, 119], [786, 262], [611, 371]];
const interactive = "button, input, select, textarea, summary, a[href]";
const layers = ["roof", "walls", "base"];

const clamp = value => Math.max(0, Math.min(1, value));
const lerp = (start, end, t) => start + (end - start) * t;
const eased = (value, start, end) => {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
};

export function connectPortrait(print) {
  const experience = document.getElementById("experience");
  const dealer = experience?.querySelector(".dealer41");
  const art = dealer?.querySelector(".dealer41-art");
  const stage = art?.querySelector(".dealer41-diorama");
  const heading = art?.querySelector(".dealer41-art-head");
  const plates = layers.map(name => stage?.querySelector(`.dealer41-${name}`));
  if (!heading || plates.some(image => !image)) return;

  const [roof] = plates;
  const portrait = print.querySelector("img");
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  const { signal } = controller;
  const overlay = document.createElementNS(SVG, "svg");
  overlay.classList.add("chapter41-connector");
  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("focusable", "false");

  function mark(tag, name) {
    const node = document.createElementNS(SVG, tag);
    node.classList.add(`chapter41-connector-${name}`);
    overlay.append(node);
    return node;
  }

  const guide = mark("path", "guide");
  const edge = mark("path", "edge");
  const tip = mark("circle", "tip");
  const outline = mark("path", "roof");
  tip.setAttribute("r", "3.4");
  document.body.append(overlay);

  let geometry;
  let frame = 0;
  let dirty = true;
  let takenOver = art.hasAttribute("data-assembled");
  const images = [portrait, ...plates];
  let ready = false;

  function clear() {
    overlay.removeAttribute("data-active");
  }

  function skipped() {
    const anchor = document.getElementById(location.hash.slice(1));
    return takenOver || reduced.matches || root.hasAttribute("data-paused") ||
      document.hidden || (anchor !== experience && experience.contains(anchor));
  }

  function measure() {
    dirty = false;
    const printBox = print.getBoundingClientRect();
    const artBox = art.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    const roofBox = roof.getBoundingClientRect();
    const headingEnd = heading.getBoundingClientRect().bottom;
    const apertureEnd = printBox.bottom;
    const rail = Math.min(printBox.left, artBox.left) - 12;
    const scale = roofBox.width / roof.naturalWidth;
    const start = apertureEnd + scrollY - innerHeight * .78;
    const stageStart = stageBox.top + stageBox.height / 2 + scrollY - innerHeight * .94;
    const beatSpan = innerHeight * .65;
    const land = stageStart + beatSpan * .18;
    if (!scale || rail < 4 || land <= start) {
      geometry = null;
      return;
    }

    // The SVG covers just the print edge, the gutter and the landing. The
    // projected corners are traced in the original 960 × 710 roof plate.
    const x = rail - 4;
    const y = apertureEnd - 4;
    const local = (px, py) => [px - x, py - y];
    const [left, back, right, front] = roofCorners.map(([px, py]) =>
      local(roofBox.left + px * scale, roofBox.top + py * scale));
    const shelf = Math.max(headingEnd + 8, roofBox.top);
    const pair = point => point.map(value => value.toFixed(1)).join(" ");
    const route = [
      `M${pair(local(printBox.right, apertureEnd))}`,
      `H${printBox.left + 12 - x}`,
      `Q${pair(local(rail, apertureEnd))} ${pair(local(rail, apertureEnd + 24))}`,
      `V${shelf - 16 - y}`,
      `Q${pair(local(rail, shelf))} ${pair(local(rail + 16, shelf))}`,
      `C${pair(local(roofBox.left + roofBox.width * .08, shelf))} ${pair([left[0] - 32, left[1] - 12])} ${pair(left)}`,
    ].join(" ");

    overlay.style.left = `${x + scrollX}px`;
    overlay.style.top = `${y + scrollY}px`;
    overlay.setAttribute("width", Math.ceil(Math.max(printBox.right - x, right[0]) + 4));
    overlay.setAttribute("height", Math.ceil(front[1] + 8));
    guide.setAttribute("d", route);
    edge.setAttribute("d", route);
    outline.setAttribute("d", `M${pair(left)}L${[back, right, front, left].map(pair).join(" ")}`);
    geometry = {
      start, land,
      end: stageStart + beatSpan * .39,
      routeLength: guide.getTotalLength(),
      outlineLength: outline.getTotalLength(),
    };
  }

  function render() {
    frame = 0;
    if (skipped() || !ready) {
      clear();
      return;
    }

    if (dirty) measure();
    if (!geometry || scrollY <= geometry.start || scrollY >= geometry.end) {
      clear();
      return;
    }

    const { start, land, end, routeLength, outlineLength } = geometry;
    const travel = clamp((scrollY - start) / (land - start));
    const build = clamp((scrollY - land) / (end - land));
    const reveal = eased(travel, 0, .045);
    const trail = reveal * (1 - eased(build, 0, .42));
    const cool = eased(travel, .15, .79);
    const color = `rgb(${Math.round(lerp(255, 177, cool))} ${Math.round(lerp(206, 229, cool))} ${Math.round(lerp(157, 248, cool))})`;
    const distance = routeLength * travel;
    const tail = Math.min(innerWidth < 760 ? 104 : 164, distance);
    const drawn = eased(build, 0, .70);
    const position = build ? outline.getPointAtLength(drawn * outlineLength) : guide.getPointAtLength(distance);
    const roofOpacity = clamp((build - .095) / .905);
    guide.style.stroke = edge.style.stroke = tip.style.fill = color;
    guide.style.opacity = trail * .3;
    guide.style.strokeDasharray = `${distance} ${routeLength + 1}`;
    edge.style.opacity = trail;
    edge.style.strokeDasharray = `${tail} ${routeLength + 1}`;
    edge.style.strokeDashoffset = tail - distance;
    tip.setAttribute("cx", position.x);
    tip.setAttribute("cy", position.y);
    tip.style.opacity = reveal * (1 - roofOpacity);
    outline.style.strokeDasharray = `${drawn * outlineLength} ${outlineLength + 1}`;
    outline.style.opacity = .96 * eased(drawn, 0, .08) * (1 - roofOpacity);
    overlay.setAttribute("data-active", "");
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function invalidate() {
    dirty = true;
    if (skipped() || !ready) clear();
    else schedule();
  }

  function artworkChanged() {
    ready = images.every(image => image.complete && image.naturalWidth > 0);
    invalidate();
  }

  function scroll() {
    if (skipped() || !ready) return;
    if (geometry && (scrollY <= geometry.start || scrollY >= geometry.end) &&
      !overlay.hasAttribute("data-active")) return;
    schedule();
  }

  function takeOver(event) {
    if (!event.target.closest(interactive)) return;
    takenOver = true;
    art.setAttribute("data-dealer-still", "");
    clear();
  }

  const resize = new ResizeObserver(invalidate);
  for (const node of [print, art, stage, experience, print.closest("main")]) resize.observe(node);
  const status = new MutationObserver(() => {
    if (art.hasAttribute("data-assembled")) takenOver = true;
    invalidate();
  });
  status.observe(art, { attributes: true, attributeFilter: ["data-assembled"] });
  status.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
  for (const type of ["pointerdown", "focusin", "click"]) {
    dealer.addEventListener(type, takeOver, { capture: true, signal });
  }
  for (const image of images) {
    image.addEventListener("load", artworkChanged, { signal });
    image.addEventListener("error", artworkChanged, { signal });
  }
  window.addEventListener("scroll", scroll, { passive: true, signal });
  window.addEventListener("resize", invalidate, { signal });
  window.addEventListener("hashchange", invalidate, { signal });
  document.addEventListener("visibilitychange", invalidate, { signal });
  reduced.addEventListener("change", invalidate, { signal });
  document.fonts.ready.then(() => { if (!signal.aborted) invalidate(); });
  artworkChanged();

  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
    resize.disconnect();
    status.disconnect();
    clear();
    art.removeAttribute("data-dealer-still");
    overlay.remove();
  };
}
