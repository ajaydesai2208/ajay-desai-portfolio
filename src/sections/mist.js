const unit = value => Math.min(1, Math.max(0, value));
const smooth = value => unit(value) ** 2 * (3 - 2 * unit(value));

function halo() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 48;
  const ink = tile.getContext("2d");
  const light = ink.createRadialGradient(24, 24, 0, 24, 24, 24);
  light.addColorStop(0, "#c9f8ff");
  light.addColorStop(.15, "#75dfff88");
  light.addColorStop(.48, "#538cff32");
  light.addColorStop(1, "#437bff00");
  ink.fillStyle = light;
  ink.fillRect(0, 0, 48, 48);
  return tile;
}

export function ignition(home) {
  const title = home.querySelector("#home-title");
  const copy = title.parentElement;
  const baseline = title.querySelector(".name-baseline");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let gathering = getComputedStyle(title).opacity === "0" && scrollY < 30;
  title.dataset.sampled = "";
  if (copy.matches(":focus-within")) gathering = false;
  if (!ctx) return { draw() {}, finish() {}, dispose() {} };
  const glow = halo();
  canvas.className = "name-light";
  canvas.setAttribute("aria-hidden", "true");
  title.after(canvas);

  let grains = [], radius, pad, width, height, left, top;
  let cursor, tip, last = 0, moved = -Infinity;
  let active = false;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;

  function sample() {
    const box = title.getBoundingClientRect();
    const mark = baseline.getBoundingClientRect();
    const style = getComputedStyle(title);
    const size = parseFloat(style.fontSize);
    left = box.left + scrollX;
    top = box.top + scrollY;
    if (width === mark.left - box.left && height === box.height) return;
    width = mark.left - box.left;
    height = box.height;
    radius = size * .69;
    pad = Math.ceil(size * 1.45);
    canvas.width = Math.ceil(width + 2 * pad);
    canvas.height = Math.ceil(height + 2 * pad);
    canvas.style.left = title.offsetLeft - pad + "px";
    canvas.style.top = title.offsetTop - pad + "px";

    // An empty inline block sits on the alphabetic baseline even with tight leading.
    ctx.translate(pad, pad);
    ctx.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    ctx.letterSpacing = style.letterSpacing;
    ctx.fillText(title.textContent, 0, mark.top - box.top, width);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    ctx.clearRect(-pad, -pad, canvas.width, canvas.height);
    grains = [];
    const stride = Math.max(1, size / 59);
    for (let y = 0; y < height + size * .2; y += stride) {
      for (let x = 0; x < width; x += stride) {
        const index = (Math.floor(y + pad) * canvas.width + Math.floor(x + pad)) * 4;
        if (pixels[index + 3] < 100) continue;
        const angle = Math.random() * Math.PI * 2;
        const depth = Math.random();
        const span = size * (.21 + Math.random());
        grains.push({
          x, y, depth, size: stride * (.45 + depth * .64),
          a: Math.cos(angle) * span, b: Math.sin(angle) * span * .78,
          dx: 0, dy: 0, energy: 0,
        });
      }
    }
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#d6efff";
    if (!grains.length) finish();
  }

  function finish() {
    if (!active && !gathering) return;
    active = gathering = false;
    cursor = tip = null;
    copy.style.removeProperty("--name-light");
    copy.style.removeProperty("--role-light");
    copy.style.removeProperty("--route-light");
    title.style.removeProperty("--wake");
    ctx.clearRect(-pad, -pad, canvas.width, canvas.height);
    for (const grain of grains) grain.dx = grain.dy = grain.energy = 0;
  }

  function wave(event) {
    if (event.pointerType === "touch" || event.buttons || gathering || reduced.matches ||
        root.hasAttribute("data-paused")) return;
    const x = event.pageX - left, y = event.pageY - top;
    if (x < -radius || x > width + radius || y < -radius || y > height + radius) return;
    tip = { x, y };
    cursor ??= { x, y };
    moved = last;
    active = true;
  }

  function draw(t) {
    const dt = Math.min(.05, t - last);
    last = t;
    if (!gathering && !active) return;
    if (gathering && (scrollY > 30 || t >= 1.78)) return finish();
    if (active && t - moved > 1.35) return finish();
    ctx.clearRect(-pad, -pad, canvas.width, canvas.height);
    const solid = smooth((t - .86) / .44);
    const pull = 1 - Math.exp(-dt * 18);
    const decay = Math.exp(-dt * 4.8);
    const strength = 1 - smooth((t - moved - .07) / .48);
    let vx = 0, vy = 0;
    if (gathering) {
      copy.style.setProperty("--name-light", solid);
      copy.style.setProperty("--role-light", smooth((t - 1.02) / .36));
      copy.style.setProperty("--route-light", smooth((t - 1.24) / .52));
    } else {
      vx = (tip.x - cursor.x) * pull;
      vy = (tip.y - cursor.y) * pull;
      cursor.x += vx;
      cursor.y += vy;
      const at = cursor.x + "px " + cursor.y + "px";
      title.style.setProperty("--wake", "radial-gradient(circle " + radius + "px at " + at +
        ", rgba(0,0,0," + (1 - strength) + ") 12%, black 98%)");
      ctx.globalAlpha = strength * .22;
      ctx.drawImage(glow, cursor.x - radius, cursor.y - radius, radius * 2, radius * 2);
    }
    const travel = vx * vx + vy * vy;
    const speed = Math.min(1, Math.sqrt(travel) / (radius * dt * 9 || 1));
    const carry = Math.min(1, radius / Math.sqrt(travel + 1));
    for (const p of grains) {
      let x, y, alpha;
      if (gathering) {
        const u = smooth((t - .29 * p.x / width - .17 * p.depth) / .76);
        const drift = (1 - u) ** 2;
        x = p.x + (p.a - p.b * u + radius * .52) * drift;
        y = p.y + (p.b + p.a * u * .8) * drift;
        alpha = smooth(t * 4) * (1 - solid) * (.35 + .65 * u);
      } else {
        // Sample the entire sweep so a fast stroke still parts the letters between frames.
        const rx = p.x - cursor.x, ry = p.y - cursor.y;
        const back = travel ? unit(-(rx * vx + ry * vy) / travel) : 0;
        const dx = rx + vx * back, dy = ry + vy * back;
        const force = strength * unit(1 - (dx * dx + dy * dy) / (radius * radius)) ** 2;
        if (!force && p.energy < .006) continue;
        p.energy = Math.max(force, p.energy * decay);
        // Opposite sides of the wake turn in opposite directions as the dust settles.
        const curl = Math.tanh((vx * dy - vy * dx) / (radius * radius * dt + .001));
        const turn = p.energy * curl * dt * 5;
        const lift = force * dt * (7 + p.depth * 6);
        const drag = force * (.26 + .39 * p.depth) * carry;
        const driftX = p.dx * decay - p.dy * turn;
        const driftY = p.dy * decay + p.dx * turn;
        p.dx = driftX + drag * vx + lift * (dx - dy * curl * speed + p.a * .33);
        p.dy = driftY + drag * vy + lift * (dy + dx * curl * speed + p.b * .47);
        x = p.x + p.dx;
        y = p.y + p.dy;
        alpha = p.energy;
      }
      ctx.globalAlpha = alpha * (.38 + p.depth * .62);
      ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
      if (p.depth > .95) {
        const r = 5 + p.size * 3;
        ctx.globalAlpha = alpha * .48;
        ctx.drawImage(glow, x - r, y - r, 2 * r, 2 * r);
      }
    }
  }

  sample();
  if (gathering) draw(0);
  home.addEventListener("focusin", finish);
  home.addEventListener("pointerdown", finish);
  const resize = new ResizeObserver(sample);
  resize.observe(title);
  resize.observe(home);
  const pause = new MutationObserver(finish);
  pause.observe(root, { attributes: true, attributeFilter: ["data-paused"] });
  reduced.addEventListener("change", finish);
  home.addEventListener("pointermove", wave, { passive: true });
  return {
    draw, finish,
    dispose() {
      finish();
      resize.disconnect();
      pause.disconnect();
      reduced.removeEventListener("change", finish);
      home.removeEventListener("focusin", finish);
      home.removeEventListener("pointerdown", finish);
      home.removeEventListener("pointermove", wave);
      canvas.remove();
    },
  };
}
