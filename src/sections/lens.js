// Thin-lens image radius in a 1000-unit field. The planet covers the inner image.
export function createLens(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  let seed = 41;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = Array.from({ length: 640 }, () => ({
    x: random() * 1120 - 560, y: random() * 1120 - 560,
    light: random() ** 3, depth: .4 + random() * .6,
  }));
  // A compact background cluster sweeps through alignment to form longer arcs.
  for (let i = 0; i < 56; i++) {
    stars.push({ x: 10 + random() * 100, y: -16 + random() * 41, light: random(), depth: .86 });
  }
  ctx.setTransform(1, 0, 0, 1, 500, 500);
  let last;
  return (progress, pass) => {
    if (progress === last) return;
    last = progress;
    ctx.clearRect(-500, -500, 1000, 1000);
    if (!pass) return;
    const ring = 208 + pass * 17;
    ctx.lineCap = "round";
    for (const star of stars) {
      const x = star.x - progress * star.depth * 260;
      const y = star.y + progress * star.depth * 100;
      const source = Math.hypot(x, y);
      const r = (source + Math.sqrt(source * source + 4 * ring * ring)) / 2;
      if (r > 498 || r < 216) continue;
      const angle = Math.atan2(y, x);
      const span = (.001 + .0038 * star.light) * Math.min(64, (r / (source + 1)) ** 1.28);
      ctx.globalAlpha = pass * (.25 + .75 * star.light) * Math.min(1, (498 - r) / 80);
      ctx.strokeStyle = star.light > .85 ? "#fff6da" : "#a1d6ff";
      ctx.lineWidth = .75 + star.light * 1.55;
      ctx.beginPath();
      ctx.arc(0, 0, r, angle - span, angle + span);
      ctx.stroke();
    }
  };
}
