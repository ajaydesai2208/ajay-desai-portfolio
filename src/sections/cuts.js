import { materialPair, contour } from "./cutMaterials.js";

// Keep the geometry API usable from the Node tests as well as Vite.
if (import.meta.env) import.meta.glob("./cuts43.css", { eager: true });

const matches = {
  "finquant/finsight": "amount",
  "finquant/lapchat": "wire",
  "feedback/legal": "phrase",
  "feedback/vaaj": "lens",
  "fridge/vaaj": "lens",
  "findash/flight": "wire",
  "chat/files": "wire",
};

const fallbacks = {
  finsight: ".finsight__slip",
  finquant: ".quant-plot",
  lapchat: ".signal-lap-channel",
  legal: ".shelf-legal-page",
  feedback: ".signal-feedback-paper",
  vaaj: ".shelf-vaaj-monitor, .shelf-vaaj-thumb img",
  fridge: ".fridge-plate",
  findash: ".sales-fit",
  flight: ".route-flight-track[data-selected=true]",
  files: ".route-mail-tray",
  chat: ".route-terminal-screen",
  anime: ".shelf-anime-anticipation, .shelf-anime-cover",
};

const colors = {
  amount: [239, 191, 129],
  wire: [146, 231, 250],
  phrase: [235, 186, 108],
  lens: [155, 225, 214],
  print: [206, 221, 218],
};

const svgNS = "http://www.w3.org/2000/svg";
const currentCuts = new WeakMap();
const loadWindow = 240;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (value) => Math.max(0, Math.min(1, value));
const ease = (t) => t * t * (3 - 2 * t);

export function matchCut(from, to) {
  return matches[[from, to].sort().join("/")] || "print";
}

function panelFor(container, slug) {
  const panel = container.querySelector(".frame41:not([hidden])");
  return panel?.dataset.product === slug ? panel : null;
}

function measure(element) {
  const bounds = element?.getBoundingClientRect();
  return bounds && (bounds.width || bounds.height) ? bounds : null;
}

function artifact(panel, slug, band) {
  const phrase = band === "phrase" && panel.querySelector("[data-phrase], mark");
  const amount = band === "amount" && slug === "finsight" &&
    (panel.querySelector('[data-landing="row"] .finsight__amount') ||
     panel.querySelector(".finsight__slip .finsight__amount"));
  return phrase || amount || panel.querySelector("[data-artifact]") ||
    (fallbacks[slug] ? panel.querySelector(fallbacks[slug]) : null);
}

function svg(tag, attributes = {}) {
  const element = document.createElementNS(svgNS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function lineIn(bounds, x1, x2, y) {
  return [x1, (x1 + x2) / 2, x2].map((x) => [x - bounds.left, y - bounds.top]);
}

function ink(value, fallback) {
  return value.startsWith("rgb(") ? value.match(/[\d.]+/g).slice(0, 3).map(Number) : fallback;
}

function chartTrace(panel, bounds) {
  const selected = panel.querySelector(".quant-instruments [aria-pressed=true]")?.dataset.instrument;
  const track = panel.querySelector("[data-chart-selected=true], .quant-track[data-artifact]") ||
    panel.querySelector(selected === "B" ? ".quant-track--B" : ".quant-track--A");
  const segments = [...(track?.querySelectorAll(".quant-mark") || [])].slice(-3);
  const marks = segments.map(measure);
  const pen = track?.querySelector(".quant-pen");
  if (marks.length !== 3 || marks.some((mark) => !mark) || !pen) return null;
  const style = getComputedStyle(pen);
  return {
    points: marks.map(({ left, top, width, height }) =>
      [left + width / 2 - bounds.left, top + height / 2 - bounds.top]),
    color: ink(style.stroke, colors.wire),
    width: parseFloat(style.strokeWidth) || 2,
    mark: Math.min(8, marks[2].width),
    square: track.classList.contains("quant-track--B"),
  };
}

function messageTrace(panel, bounds) {
  const lane = panel.querySelector(".signal-lap-lane:not(.signal-lap-return) i");
  const rail = measure(lane);
  if (!rail?.width) return null;
  const { left, right, top, height } = rail;
  return {
    points: lineIn(bounds, left, right, top + height / 2),
    color: ink(getComputedStyle(lane).backgroundColor, [54, 57, 46]),
    width: height,
  };
}

function artifactTrace(panel, slug, band, bounds) {
  const target = artifact(panel, slug, band);
  if (!target) return null;
  const rect = target.matches("mark, [data-phrase]") ? target.getClientRects()[0] : measure(target);
  if (!rect?.width) return null;

  // The fit and route are already vector paths. Read their painted coordinates.
  const transform = target.getScreenCTM?.();
  const length = transform && target.getTotalLength?.();
  const points = length
    ? [0, .5, 1].map((fraction) => {
      const point = target.getPointAtLength(length * fraction).matrixTransform(transform);
      return [point.x - bounds.left, point.y - bounds.top];
    })
    : lineIn(bounds, rect.left, rect.right, band === "phrase" ? rect.bottom - 1 : rect.top);
  return { points, color: colors[band], width: band === "phrase" ? 3 : 1.5 };
}

function surface(panel, spec, bounds, band) {
  const [slug, pigment, kind, selector] = spec;
  const node = selector.split(", ").map(q => panel.querySelector(q)).find(el => measure(el)?.width);
  const box = measure(node);
  if (!box?.height) return artifactTrace(panel, slug, band, bounds);
  const color = pigment.slice(1).match(/../g).map(pair => parseInt(pair, 16));
  if (kind === "line") {
    const trace = artifactTrace(panel, slug, band, bounds);
    if (trace) return { ...trace, color };
  }
  return { points: contour(kind, box, bounds), color, width: 2 };
}

function endpoint(panel, slug, band, bounds, chartToChat, spec) {
  if (chartToChat) {
    return slug === "finquant" ? chartTrace(panel, bounds) : messageTrace(panel, bounds);
  }
  if (slug === "finquant" && band === "amount") {
    const chart = chartTrace(panel, bounds);
    if (chart) return chart;
  }
  return spec ? surface(panel, spec, bounds, band) : artifactTrace(panel, slug, band, bounds);
}

function thumbnail(link) {
  const image = link?.querySelector("img");
  const bounds = measure(image);
  if (!bounds?.width || !bounds.height || !image.complete || !image.naturalWidth) return null;
  return { bounds, src: image.currentSrc || image.src };
}

export function captureCut(container, link, from, to) {
  currentCuts.get(container)?.();
  if (from === to || document.hidden || document.documentElement.hasAttribute("data-paused")) return;
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  if (preference.matches) return;
  const panel = panelFor(container, from);
  const bounds = measure(container);
  if (!bounds?.width) return;

  const band = matchCut(from, to);
  const chartToChat = band === "wire" && (from === "lapchat" || to === "lapchat");
  const neighbor = link?.closest(".neighbors41");
  const pair = neighbor && materialPair(from, to);
  const origin = neighbor && panel ? endpoint(panel, from, band, bounds, chartToChat, pair?.[0]) : null;
  // The full chart can have scrolled past the header. The adjacent link
  // carries the same three live samples at a smaller scale.
  if (chartToChat && origin?.mark) {
    const quote = measure(link.querySelector(".quote43"));
    const plot = measure(panel.querySelector(".quant-grid svg"));
    if (quote && plot && quote.top >= 60 && quote.bottom <= innerHeight) {
      const sx = quote.width * 480 / (205 * plot.width);
      const sy = quote.height / plot.height;
      origin.projection = {
        sx, sy,
        x: quote.left - 275 * quote.width / 205 + (bounds.left - plot.left) * sx,
        y: quote.top + (bounds.top - plot.top) * sy,
      };
    }
  }
  // Neighbor activation brings the heading back into view. Register the
  // seam to the visible object, or its thumbnail when the object is gone.
  if (origin && !chartToChat) {
    const visible = origin.points.some(([, y]) => y + bounds.top >= 64 && y + bounds.top <= innerHeight);
    const preview = measure(link.querySelector("img")) || measure(link);
    if (!visible && preview?.width && preview.bottom > 64 && preview.top < innerHeight) {
      const box = { ...preview.toJSON(), height: Math.min(preview.height, 58) };
      origin.points = contour(pair?.[0][2], box, bounds);
    } else if (!visible) return;
  }
  const image = origin ? null : thumbnail(link);
  if (!origin && !image) return;

  const listeners = new AbortController();
  const { signal } = listeners;
  const deadline = performance.now() + loadWindow;
  const cut = { pair, from, to, departure:bounds, band, chartToChat, origin, image, preference, signal, deadline };
  const observePause = new MutationObserver(() => {
    if (document.documentElement.hasAttribute("data-paused")) stop();
  });
  function stop() {
    listeners.abort();
    clearTimeout(expiry);
    observePause.disconnect();
    if (currentCuts.get(container) === stop) currentCuts.delete(container);
  }
  const expiry = setTimeout(stop, loadWindow);
  cut.start = () => clearTimeout(expiry);
  cut.stop = stop;
  currentCuts.set(container, stop);
  for (const type of ["pointerdown", "keydown", "wheel", "touchmove", "resize", "popstate", "hashchange", "pagehide"]) {
    window.addEventListener(type, stop, { capture: true, passive: true, signal });
  }
  window.visualViewport?.addEventListener("resize", stop, { signal });
  document.addEventListener("visibilitychange", stop, { signal });
  preference.addEventListener("change", stop, { signal });
  observePause.observe(document.documentElement, { attributes: true, attributeFilter: ["data-paused"] });
  return cut;
}

let maskSequence = 0;
function protectCopy(layer, panel, bounds, allText) {
  const id = "cut43-copy-" + ++maskSequence;
  const mask = svg("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: bounds.width, height: bounds.height });
  mask.append(svg("rect", { width: bounds.width, height: bounds.height, fill: "white" }));
  const copy = panel.querySelectorAll(
    "button, input, select, summary, .work-bar h2, .product-head h3, .product-head p, .signal-lap-lane span, .signal-lap-device :is(p, header, .signal-lap-readout), .quant-time, .quant-scale"
  );
  const range = document.createRange();
  const protectedNodes = [...copy];
  if (allText) {
    const walker = document.createTreeWalker(panel, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (walker.currentNode.textContent.trim() && !walker.currentNode.parentElement.closest("[hidden]")) protectedNodes.push(walker.currentNode);
    }
  }
  for (const node of protectedNodes) {
    const control = node.matches?.("button, input, select, summary, .signal-lap-status, .signal-lap-placeholder");
    range.selectNodeContents(node);
    const rects = control ? [node.getBoundingClientRect()] : range.getClientRects();
    for (const box of rects) {
      if (!box.width || box.top >= bounds.bottom || box.bottom <= bounds.top) continue;
      mask.append(svg("rect", {
        x: box.left - bounds.left - 2, y: box.top - bounds.top - 2,
        width: box.width + 4, height: box.height + 4, rx: 2, fill: "black",
      }));
    }
  }
  layer.append(mask);
  return "url(#" + id + ")";
}

function traceLayer(container, panel, bounds, cut, target, duration) {
  const layer = svg("svg", { class: "cut43-trace", "aria-hidden": "true", "data-cut43": cut.band });
  // A neighbor click reframes the entire stage. Preserve the old chart's screen
  // coordinates through that jump, then settle onto the newly measured lane.
  const viewport = cut.chartToChat && cut.origin.mark;
  const shared = viewport || !cut.chartToChat;
  const field = shared ? new DOMRect(0, 0, innerWidth, innerHeight) : bounds;
  if (shared) {
    Object.assign(layer.style, {
      inset: "auto", left: scrollX + "px", top: scrollY + "px",
      width: field.width + "px", height: field.height + "px",
    });
  }
  const mask = svg("g", { mask: protectCopy(layer, shared ? panel.closest(".work41") : panel, field, !cut.chartToChat) });
  const face = svg("g");
  mask.append(face);
  const outline = !cut.chartToChat && (cut.origin.points.length === 12 || target.points.length === 12);
  const stroke = svg(outline ? "polygon" : "polyline", { class: "cut43-line" });
  if (outline) {
    layer.dataset.material = cut.from + "/" + cut.to;
    stroke.style.fill = "currentColor";
    stroke.style.fillOpacity = ".085";
    // A chart opens out along its three live samples. Leave their indices intact.
    for (const end of [cut.origin, target]) {
      if (end.points.length === 3) {
        const [a, b, c] = end.points;
        end.points = [a, b, c, c, c, c, c, b, a, a, a, a];
      }
    }
  }
  const chart = cut.origin.mark ? cut.origin : target;
  const marks = chart.mark ? chart.points.map(() => svg("rect", { rx: chart.square ? .5 : 8 })) : [];
  if (chart.mark) layer.dataset.cut43 = cut.chartToChat ? "message" : cut.band;
  face.append(stroke, ...marks);
  layer.append(mask);
  const backing = viewport && svg("path", {
    fill:"none", stroke:"#d1e7d9", "stroke-linecap":"round", "stroke-linejoin":"round",
  });
  if (backing) face.prepend(backing);
  layer.inert = true;
  (shared ? document.body : container).append(layer);

  function paint(p) {
    const { origin } = cut;
    const t = ease(clamp((p - (viewport ? .13 : .04)) / (viewport ? .73 : .83)));
    const midpoint = Math.sin(Math.PI * t);
    const points = origin.points.map(([x, y], index) =>
      [mix(x, target.points[index][0], t), mix(y, target.points[index][1], t)]);
    // Give the selected trace room on a phone before it narrows into the channel.
    if (cut.chartToChat && bounds.width <= 520) {
      const center = (points[0][0] + points[2][0]) / 2;
      const scale = 1 + .25 * midpoint;
      const shift = Math.max(8 - (center + (points[0][0] - center) * scale),
        Math.min(0, bounds.width - 8 - (center + (points[2][0] - center) * scale)));
      for (const point of points) point[0] = center + (point[0] - center) * scale + shift;
    }
    if (shared) {
      const { x: left, y: top, sx = 1, sy = 1 } = origin.projection ?? cut.departure;
      const x = mix(left, bounds.left, t);
      const y = mix(top, bounds.top, t);
      face.setAttribute("transform", `translate(${x} ${y}) scale(${mix(sx, 1, t)} ${mix(sy, 1, t)})`);
    }
    if (backing) {
      backing.setAttribute("d", "M" + points.map(point => point.join(",")).join("L"));
      backing.setAttribute("stroke-width", 16 - 11*t);
      backing.setAttribute("opacity", 1 - ease(clamp(t*1.55)));
    }
    const color = origin.color.map((channel, i) => Math.round(mix(channel, target.color[i], t)));
    const width = mix(origin.width, target.width, t) + (cut.chartToChat ? 2.1 : 1.25) * midpoint;
    face.style.color = `rgb(${color.join(" ")})`;
    layer.style.opacity = 1 - ease(clamp((p - .76) / .24));
    stroke.setAttribute("points", points.map((point) => point.join(",")).join(" "));
    stroke.setAttribute("stroke-width", width);
    const markSize = chart.mark * (chart === origin ? 1 - t : t);
    marks.forEach((mark, index) => {
      const [x, y] = points[index];
      mark.setAttribute("x", x - markSize / 2);
      mark.setAttribute("y", y - markSize / 2);
      mark.setAttribute("width", markSize);
      mark.setAttribute("height", markSize);
    });
  }

  let frame;
  let previous = performance.now(), elapsed = 0;
  function advance(now) {
    // A shader warmup or a suspended frame must not skip the shared shape.
    elapsed += Math.min(50, Math.max(0, now - previous));
    previous = now;
    const progress = clamp(elapsed / duration);
    paint(progress);
    // Keep the exact landing geometry through one paint even after a missed frame.
    frame = requestAnimationFrame(progress === 1 ? cut.stop : advance);
  }
  cut.signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    layer.remove();
  }, { once: true });
  paint(0);
  frame = requestAnimationFrame(advance);
}

function thumbnailLayer(cut, destination) {
  const { src, bounds } = cut.image;
  if (!destination || !Element.prototype.animate || !src) {
    cut.stop();
    return;
  }
  const art = document.createElement("div");
  art.className = "cut43-thumb";
  art.dataset.cut43 = "thumbnail";
  art.setAttribute("aria-hidden", "true");
  art.inert = true;
  art.style.backgroundImage = `url(${JSON.stringify(src)})`;
  art.style.width = bounds.width + "px";
  art.style.height = bounds.height + "px";
  const scale = Math.min(1.24, destination.width / bounds.width, destination.height / bounds.height);
  const x = destination.left + (destination.width - bounds.width * scale) / 2;
  const y = destination.top + (destination.height - bounds.height * scale) / 2;
  document.body.append(art);
  const move = art.animate([
    { transform: `translate(${bounds.left}px, ${bounds.top}px)`, opacity: .94 },
    { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 0 },
  ], { duration: 300, easing: "cubic-bezier(.25,.72,.18,1)", fill: "both" });
  move.onfinish = cut.stop;
  cut.signal.addEventListener("abort", () => {
    move.cancel();
    art.remove();
  }, { once: true });
}

export function playCut(container, cut) {
  if (!cut || cut.signal.aborted) return;
  const panel = panelFor(container, cut.to);
  const bounds = measure(container);
  if (!panel || !bounds?.width || performance.now() > cut.deadline || cut.preference.matches || document.hidden ||
      document.documentElement.hasAttribute("data-paused")) {
    cut.stop();
    return;
  }

  cut.start();
  // Carry the previous material only along the edges, clear of the live controls.
  const pigments = { finsight:"#8b4935", finquant:"#9ccfc0", lapchat:"#77917a", legal:"#d9c494",
    feedback:"#ecbf72", vaaj:"#7988cc", fridge:"#dc824f", findash:"#729aae",
    flight:"#58afbc", files:"#e3bd88", chat:"#66bc91", anime:"#df7866" };
  if (panel.animate) {
    const spill = document.createElement("div");
    spill.className = "cut44-light";
    spill.setAttribute("aria-hidden", "true");
    container.append(spill);
    spill.style.boxShadow = `inset 0 14px 55px ${pigments[cut.from]}73, inset 0 -12px 45px ${pigments[cut.to]}45`;
    const light = spill.animate([{opacity:1},{opacity:0}], { duration: 290, easing: "ease-out" });
    light.onfinish = () => spill.remove();
    cut.signal.addEventListener("abort", () => { light.cancel(); spill.remove(); }, { once:true });
  }
  if (cut.image) {
    thumbnailLayer(cut, measure(artifact(panel, cut.to, cut.band)));
    return cut.stop;
  }
  const target = endpoint(panel, cut.to, cut.band, bounds, cut.chartToChat, cut.pair?.[1]);
  if (!target) {
    cut.stop();
    return;
  }
  const resize = new ResizeObserver(() => {
    if (Math.abs(container.offsetWidth - bounds.width) > 1 || Math.abs(container.offsetHeight - bounds.height) > 1) cut.stop();
  });
  resize.observe(container);
  cut.signal.addEventListener("abort", () => resize.disconnect(), { once: true });
  traceLayer(container, panel, bounds, cut, target, bounds.width <= 520 ? 450 : 400);
  return cut.stop;
}
