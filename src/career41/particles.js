const pad = 12;

// Use browser line breaks so the particles track font loading and mobile wrapping.
function sample(note, box, ctx) {
  const range = document.createRange();
  for (const element of note.children) {
    const style = getComputedStyle(element);
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.letterSpacing = style.letterSpacing;
    ctx.textBaseline = "middle";
    const node = element.firstChild;
    for (const match of node.data.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getBoundingClientRect();
      ctx.fillText(match[0], rect.left - box.left + pad, rect.top + rect.height / 2 - box.top + pad);
    }
  }
  const { width, height } = ctx.canvas;
  const { data } = ctx.getImageData(0, 0, width, height);
  const stars = [];
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      if (data[(y * width + x) * 4 + 3] < 90) continue;
      const angle = Math.random() * Math.PI * 2;
      const radius = 6 + Math.random() * 28;
      stars.push({ x, y, dx: Math.cos(angle) * radius, dy: Math.sin(angle) * radius,
        brightness: Math.random() });
    }
  }
  return stars;
}

function prepare(note, box) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(box.width) + pad * 2;
  canvas.height = Math.ceil(box.height) + pad * 2;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  const stars = sample(note, box, ctx);
  if (!stars.length) return;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.style.width = canvas.width + "px";
  canvas.style.height = canvas.height + "px";
  canvas.width *= scale;
  canvas.height *= scale;
  ctx.scale(scale, scale);
  canvas.setAttribute("aria-hidden", "true");
  let edge = -120;

  function finish() {
    note.style.removeProperty("--edge");
    delete note.dataset.gather;
    canvas.remove();
  }

  function draw(next) {
    if (next === edge && canvas.isConnected) return;
    edge = next;
    if (!canvas.isConnected) {
      note.after(canvas);
      note.dataset.gather = "";
    }
    note.style.setProperty("--edge", edge + "px");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const { x, y, dx, dy, brightness } of stars) {
      const distance = y - pad - edge;
      if (distance < -16 || distance > 150) continue;
      const drift = Math.min(1, Math.max(0, distance / 85)) ** 2;
      const px = x + dx * drift;
      const py = y + dy * drift;
      ctx.globalAlpha = Math.min(1, (distance + 16) / 24, (150 - distance) / 95) * (.2 + brightness * .8);
      ctx.fillStyle = brightness > .96 ? "#83f4ff" : "#cedeff";
      const size = .6 + brightness;
      ctx.fillRect(px, py, size, size);
      if (brightness > .991 && distance > 16) {
        ctx.fillRect(px - 2, py, 6, .75);
        ctx.fillRect(px, py - 2, .75, 6);
      }
    }
  }
  return { draw, finish, box, get edge() { return edge; } };
}

export function startStardust(root, reduced) {
  const active = new Map();
  let frame, last, moved, previous;
  function queue() {
    if (!frame && active.size) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    if (document.hidden) return;
    if (scrollY !== previous) moved = now;
    previous = scrollY;
    const dt = Math.min(32, now - (last ?? now));
    last = now;
    const height = innerHeight;
    const band = Math.min(160, height * .2);
    // Read every visible box before writing any masks or canvas pixels.
    const boxes = [...active.keys()].map(note => [note, note.getBoundingClientRect()]);
    for (const [note, rect] of boxes) {
      const effect = active.get(note);
      const visible = height - rect.top;
      if (visible < 0) continue;
      // Let native scroll lead. When it stops, resolve only the exposed lines.
      const target = Math.min(visible + 20, rect.height + 20);
      const catchup = now - moved > 90 ? Math.min(target, effect.edge + dt * .48) : effect.edge;
      const edge = Math.max(effect.edge, visible - band, catchup);
      if (edge >= rect.height + 16 || rect.width !== effect.box.width || rect.height !== effect.box.height) {
        effect.finish();
        active.delete(note);
        observer.unobserve(note);
      } else {
        effect.draw(edge);
        if (edge < target) queue();
      }
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
      if (!isIntersecting) {
        active.get(target)?.finish();
        active.delete(target);
      } else if (rect.top < innerHeight * .8 || !rect.width) {
        observer.unobserve(target);
      } else {
        const effect = prepare(target, rect);
        if (effect) active.set(target, effect);
      }
    }
    queue();
  }, { rootMargin: "0px 0px 220px" });
  function stop() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    active.forEach(effect => effect.finish());
    active.clear();
  }
  root.querySelectorAll(".career41-note").forEach(note => observer.observe(note));
  const controller = new AbortController();
  const options = { passive: true, signal: controller.signal };
  window.addEventListener("scroll", queue, options);
  window.addEventListener("resize", queue, options);
  document.addEventListener("visibilitychange", queue, options);
  reduced.addEventListener("change", stop, options);
  return () => {
    controller.abort();
    stop();
  };
}
