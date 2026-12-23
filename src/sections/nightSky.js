function randomSource(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const clamp = (x) => Math.max(0, Math.min(1, x));

function starSprite(warm) {
  const disc = document.createElement("canvas");
  disc.width = disc.height = 64;
  const c = disc.getContext("2d");
  if (!c) return disc;
  const light = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.065, "#ffffff");
  light.addColorStop(0.12, warm ? "#ffe5bdcc" : "#bce1ffdc");
  light.addColorStop(0.33, warm ? "#ffbb7545" : "#679aff50");
  light.addColorStop(1, "#6daaff00");
  c.fillStyle = light;
  c.fillRect(0, 0, 64, 64);
  return disc;
}

export function starfield(sky) {
  const canvas = document.createElement("canvas");
  canvas.className = "night-band";
  const c = canvas.getContext("2d");
  if (!c) return { draw() {}, dispose() {} };
  sky.append(canvas);
  const random = randomSource(1441 + Math.floor(Math.random()*87000));
  const sprites = [starSprite(false), starSprite(true)];
  const stars = Array.from({ length: 2800 }, (_, i) => {
    const x = random();
    const spread = (random() + random() + random() - 1.5) * (0.07 + random() * 0.3);
    const y = i < 640 ? random() : 0.6 - x * 0.68 + 0.045 * Math.sin(x * 13) + spread;
    const r = (1 - random() ** 0.34) * 0.44 + 0.08;
    const a = random() * 2 * Math.PI;
    return {
      x,
      y,
      dx: r * Math.cos(a),
      dy: r * Math.sin(a),
      delay: random() * 0.43,
      magnitude: random() ** 6,
      warm: random() < 0.14,
      phase: random() * 9,
    };
  });
  let last = -1,
    settled = false;
  function resize() {
    const width = Math.min(2100, Math.round(sky.clientWidth * Math.min(2, devicePixelRatio)));
    const height = Math.round((width * sky.clientHeight) / Math.max(1, sky.clientWidth));
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    settled = false;
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(sky);
  const glints = [];
  for (const star of stars.slice(0, 640).filter((s) => s.magnitude > 0.83)) {
    const dot = document.createElement("i");
    dot.style.left = star.x * 100 + "%";
    dot.style.top = star.y * 100 + "%";
    dot.style.animationDelay = star.phase * 0.72 + 1.2 + "s";
    sky.append(dot);
    glints.push(dot);
  }
  return {
    draw(time) {
      if (settled || time - last < 1 / 50) return;
      last = time;
      const w = canvas.width,
        h = canvas.height;
      c.clearRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";
      // Dim unresolved clusters beneath the individual stellar cores.
      c.globalAlpha = 0.019 * clamp((time - 0.28) / 1.12);
      for (let i = 650; i < 1020; i++) {
        const s = stars[i],
          r = w * (0.035 + 0.12 * s.magnitude);
        c.drawImage(sprites[Number(s.warm)], s.x * w - r / 2, s.y * h - r / 2, r, r);
      }
      for (const s of stars) {
        const u = clamp((time - s.delay) / 1.68);
        const flight = (1 - u) ** 3;
        const x = (s.x + flight * (s.dx - s.dy * u)) * w;
        const y = (s.y + flight * (s.dy + s.dx * u)) * h;
        if (x < 0 || x > w || y < 0 || y > h) continue;
        const bloom = Math.exp(-(((u - 0.68) * 6) ** 2));
        const size = (0.68 + 1.34 * s.magnitude ** 3) * Math.min(1.7, w / 870 + 0.6);
        c.globalAlpha = clamp((0.21 + 0.68 * s.magnitude ** 2 + 0.31 * bloom) * clamp(u * 4));
        if (s.magnitude < 0.68) {
          c.fillStyle = s.warm ? "#ffd8ac" : "#aecfff";
          c.fillRect(x, y, size * 0.63, size * 0.63);
        } else {
          const span = size * (3.7 + 6 * bloom);
          c.drawImage(sprites[Number(s.warm)], x - span / 2, y - span / 2, span, span);
        }
      }
      settled = time >= 2.12;
    },
    dispose() {
      observer.disconnect();
      canvas.remove();
      glints.forEach((node) => node.remove());
    },
  };
}

// Height field with ridged noise, impact bowls and sun-facing crater lips.
export function rock(seed, size) {
  const random = randomSource(seed);
  const plate = document.createElement("canvas");
  plate.className = "meteorite";
  plate.width = plate.height = size;
  const c = plate.getContext("2d");
  if (!c) return plate;
  const terrain = new Float32Array(size * size);
  const pits = Array.from({ length: 10 }, () => [
    random() - 0.5,
    random() - 0.5,
    random() * 0.16 + 0.03,
  ]);
  const field = Float32Array.from({ length: 128 * 128 }, () => random() - 0.5);
  const value = (x, y) => field[(x & 127) + (y & 127) * 128];
  function noise(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const a = x - i,
      b = y - j;
    return (
      (1 - b) * ((1 - a) * value(i, j) + a * value(i + 1, j)) +
      b * ((1 - a) * value(i, j + 1) + a * value(i + 1, j + 1))
    );
  }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i / size) * 2 - 1,
        y = (j / size) * 2 - 1;
      const q =
        1 -
        x * x * 1.4 -
        y * y * 1.83 +
        x * y * 0.49 +
        noise(x * 3, y * 3) * 0.66 +
        noise(x * 11, y * 11) * 0.16;
      if (q <= 0) continue;
      let z = Math.sqrt(q) * 0.68;
      for (let k = 3; k < 100; k *= 2) z += (Math.abs(noise(k * x, k * y)) * 1.47) / k;
      for (const [cx, cy, r] of pits) {
        const d = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r);
        if (d < 1.4) z += r * (d < 1 ? 0.68 * d - 0.54 : 0.35 * (1.4 - d));
      }
      terrain[i + j * size] = z;
    }
  const img = c.createImageData(size, size);
  for (let i = 0; i < terrain.length; i++) {
    if (!terrain[i]) continue;
    const dx = (terrain[i - 1] - terrain[i + 1]) * size * 0.25;
    const dy = (terrain[i - size] - terrain[i + size]) * size * 0.25;
    const direct = Math.max(0, (dx * 0.88 - dy * 0.41 - 0.1) / Math.sqrt(1 + dx * dx + dy * dy));
    const light = direct * (145 + random() * 87);
    img.data.set([12 + light, 18 + light * 0.96, 29 + light * 0.91, 255], i * 4);
  }
  c.putImageData(img, 0, 0);
  return plate;
}

export function fragments(eclipse, front, earth) {
  const rocks = [
    [-2.59, 0.44, 5.4],
    [-2.38, 0.46, 1.8],
    [-2.77, 0.48, 1.1],
    [-2.7, 0.48, 0.7],
    [2.47, 0.54, 3.7],
    [2.35, 0.55, 1.45],
    [1.74, 0.49, 1.1],
    [0.82, 0.53, 2.1],
  ].map(([a, r, size], i) => {
    const node = rock(172 + i * 31, i === 0 ? 112 : size < 2 ? 34 : 64);
    node.style.width = size + "%";
    eclipse.append(node);
    return { node, a, r };
  });
  const distant = rock(875, 76);
  earth.prepend(distant);
  return {
    draw(t, launch, tilt, bank) {
      const angle = (tilt * Math.PI) / 180;
      for (const { node, a, r } of rocks) {
        const phase = a + t * 0.034 * (0.5 / r) ** 1.5 + launch * 0.93;
        const z = Math.sin(phase),
          x = r * Math.cos(phase),
          y = r * z * 0.192 * bank;
        const behind = z < 0;
        if (behind !== node.classList.contains("behind")) {
          node.classList.toggle("behind", behind);
          if (behind) eclipse.querySelector(".hero4-planet").before(node);
          else front.after(node);
        }
        const dx = 100 * (x * Math.cos(angle) - y * Math.sin(angle));
        const dy = 100 * (x * Math.sin(angle) + y * Math.cos(angle));
        const unit = 100 / parseFloat(node.style.width);
        node.style.transform =
          "translate(" +
          (dx * unit - 50) +
          "%," +
          (dy * unit - 50) +
          "%) scale(" +
          (1 + z * 0.28) +
          ") rotate(" +
          (12 * Math.sin(t * 0.16 + a) + launch * 24) +
          "deg)";
      }
    },
    dispose() {
      rocks.forEach(({ node }) => node.remove());
      distant.remove();
    },
  };
}
