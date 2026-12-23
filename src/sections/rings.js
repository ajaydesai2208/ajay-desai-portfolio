import { starfield, fragments } from "./nightSky";
import "./rings.css";

// Project a thin annulus into two plates, with the planet between them.
// Baking the radial scattering and shadow once avoids redrawing ice grains per frame.
function ring(front) {
  const canvas = document.createElement("canvas");
  canvas.className = front ? "ice-band near-ice" : "ice-band far-ice";
  canvas.width = 2048;
  canvas.height = 198;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  const data = pixels.data;
  let seed = 747;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const density = Array.from({ length: 2049 }, (_, i) => {
    const r = i / 2;
    const bands =
      Math.exp(-(((r - 697) / 61) ** 2)) * 0.57 +
      Math.exp(-(((r - 778) / 28) ** 2)) * 0.84 +
      Math.exp(-(((r - 846) / 20) ** 2)) * 0.43 +
      Math.exp(-(((r - 907) / 4) ** 2)) * 0.17;
    return (
      bands *
      (0.52 + 0.48 * random()) *
      (0.88 + 0.12 * Math.sin(i * 0.44)) *
      (r > 805 && r < 821 ? 0.05 : 1)
    );
  });
  for (let j = 0; j < 198; j++) {
    const y = (front ? j + 0.5 : j - 197.5) * 5.2;
    for (let i = 0; i < 2048; i++) {
      const x = i - 1024;
      const radius = Math.sqrt(x * x + y * y);
      if (radius < 540 || radius > 1023) continue;
      const index = (j * 2048 + i) * 4;
      const shadow = x < 0 ? Math.min(1, Math.max(0.055, (Math.abs(y) - 385) / 110)) : 1;
      const scatter = (0.35 + random() * 0.95) * (x > 0 ? 1.28 : 0.84);
      const warm = radius > 815;
      data[index] = warm ? 242 : 171;
      data[index + 1] = warm ? 202 : 211;
      data[index + 2] = warm ? 152 : 255;
      data[index + 3] = density[Math.floor(radius * 2)] * shadow * scatter * (front ? 185 : 124);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

export function optics() {
  const home = document.querySelector("#home");
  const eclipse = home.querySelector(".hero4-eclipse");
  const sky = home.querySelector(".hero4-sky");
  const back = ring(false),
    front = ring(true);
  const light = document.createElement("div");
  light.className = "grazing-light";
  home.querySelector(".hero4-planet").before(back);
  eclipse.append(front, light);
  const stars = starfield(sky);
  const debris = fragments(eclipse, front, document.querySelector(".expedition"));
  return {
    draw({ time, cameraX: x, cameraY: y, depth: launch, light: exposure }) {
      stars.draw(time);
      sky.style.transform = "scale(1.04) translate(" + -x * 1.5 + "%," + -y * 1.5 + "%)";
      eclipse.style.transform = "translate(" + x * 2.2 + "%," + y * 2.2 + "%)";
      const tilt = -17 + 2 * x + launch * 12 + Math.sin(time * 0.17) * 0.85;
      const bank = 0.82 + y * 0.32 + 0.07 * Math.cos(time * 0.27) + launch * 0.65;
      debris.draw(time, launch, tilt, bank);
      const plane = "rotate(" + tilt + "deg) scaleY(" + bank + ")";
      back.style.transform = front.style.transform = plane;
      light.style.transform = "scaleX(" + (1 + 0.22 * Math.sin(time * 1.3) + launch * 2) + ")";
      light.style.opacity = exposure * (0.72 + launch * 0.3);
    },
    dispose() {
      sky.style.removeProperty("transform");
      eclipse.style.removeProperty("transform");
      stars.dispose();
      debris.dispose();
      front.remove();
      back.remove();
      light.remove();
    },
  };
}
