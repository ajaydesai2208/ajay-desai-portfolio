import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import Resumes from "../components/Resumes";
import "./hero4.css";


const unit = value => Math.max(0, Math.min(1, value));

function easeBetween(value, start, end) {
  const t = unit((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

const plates = [
  ["orbit", 1120, 1120],
  ["corona", 1120, 1120],
  ["sun", 1120, 1120],
  ["planet", 1120, 1120],
  ["debris-mid", 1000, 1000],
  ["debris-near", 1000, 1000],
  ["dust-far", 940, 700],
  ["dust-near", 1100, 820],
];

export default function Hero({ paused = false }) {
  const hero = useRef(null);
  const artwork = useRef(null);
  const trace = useRef(null);

  useEffect(() => () => {
    document.documentElement.style.removeProperty("--arrival");
  }, []);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) {
      document.documentElement.style.removeProperty("--arrival");
      return;
    }
    if (paused) return;

    const section = hero.current;
    const scene = artwork.current;
    let lens;
    import("./lens").then(({ createLens }) => {
      if (signal.aborted) return;
      lens = createLens(scene.querySelector(".lens"));
      schedule();
    }).catch(console.error);
    const primary = scene.querySelector(".hero4-sun");
    const corona = scene.querySelector(".hero4-corona");
    const traceSvg = trace.current;
    const trail = traceSvg.querySelector("path");
    const portrait = document.querySelector("#about figure");
    const layers = [...scene.querySelectorAll("[data-depth]")];
    const images = [...scene.querySelectorAll("[data-plate]")];
    const controller = new AbortController();
    const { signal } = controller;
    let frame = 0;
    let sectionTop = 0;
    let height = 1;
    let distance = 1;
    let lastProgress = -1;
    let ready = false;

    function draw() {
      frame = 0;
      if (document.hidden || preference.matches || document.documentElement.hasAttribute("data-paused")) return;
      const progress = unit((scrollY - sectionTop) / (height * .81));
      if (progress !== lastProgress) {
        document.documentElement.style.setProperty("--arrival", progress.toFixed(4));
        lastProgress = progress;
      }
      if (!ready) return;

      const clear = easeBetween(progress, .02, .33);
      const approach = easeBetween(progress, .11, .73);
      const pass = easeBetween(progress, .08, .34) * (1 - easeBetween(progress, .42, .86));
      const signalStrength = easeBetween(progress, .29, .86);

      // The silhouette stays registered while light and grit separate by depth.
      lens?.(approach, pass);
      primary.style.transform = `translate3d(${clear * distance * 4.8}%, ${-clear * 1.55}%, 0)`;
      corona.style.opacity = 1 - .45 * clear;
      for (const layer of layers) {
        const depth = Number(layer.dataset.depth);
        const travel = approach * depth * distance;
        layer.style.transform = `translate3d(${travel * 24}%, ${-travel * 19}%, 0) scale(${1 + travel * .85})`;
        layer.style.opacity = pass * Number(layer.dataset.exposure);
      }
      traceSvg.style.opacity = .9 * easeBetween(progress, .28, .57);
      trail.style.strokeDashoffset = 1 - signalStrength;
    }

    function schedule() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }

    function onScroll() {
      const offset = scrollY - sectionTop;
      if (lastProgress === 1 && offset >= height * .81) return;
      if (lastProgress === 0 && offset <= 0) return;
      schedule();
    }

    function measure() {
      const bounds = section.getBoundingClientRect();
      const frameBounds = portrait?.getBoundingClientRect();
      sectionTop = bounds.top + scrollY;
      height = Math.max(1, bounds.height);
      const width = bounds.width;
      const phone = width < 760;
      distance = phone ? .56 : 1;
      const endX = frameBounds ? frameBounds.left - bounds.left - 8 : width * (phone ? .06 : .64);
      const endY = frameBounds ? Math.max(height, frameBounds.top - bounds.top - 8) : height;
      const path = phone
        ? `M${width * .955} ${height * .44} C${width * .97} ${height * .56} ${width * .13} ${height * .45} ${endX} ${height * .65} Q${endX} ${height * .82} ${endX} ${endY}`
        : `M${width * .937} ${height * .50} C${width * .97} ${height * .61} ${width * .92} ${height * .72} ${width * .76} ${height * .77} S${endX} ${height * .9} ${endX} ${endY}`;
      traceSvg.setAttribute("viewBox", `0 0 ${width} ${endY}`);
      traceSvg.style.height = `${endY}px`;
      trail.setAttribute("d", path);
      schedule();
    }

    window.addEventListener("scroll", onScroll, { passive: true, signal });
    window.addEventListener("resize", measure, { signal });
    document.addEventListener("visibilitychange", schedule, { signal });

    const resize = new ResizeObserver(measure);
    resize.observe(section);
    if (portrait) resize.observe(portrait);
    measure();

    for (const image of images) {
      if (!image.hasAttribute("src")) image.src = image.dataset.plate;
    }
    Promise.all(images.slice(0, 4).map(image => image.decode())).then(() => {
      if (signal.aborted) return;
      ready = true;
      scene.dataset.ready = "";
      schedule();
    }).catch(() => { /* The static plate remains visible if a layer fails. */ });

    return () => {
      controller.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused]);

  return (
    <section className="hero4" id="home" ref={hero} aria-labelledby="home-title">
      <div className="hero4-art" ref={artwork} aria-hidden="true">
        <div className="hero4-sky" />
        <div className="hero4-eclipse">
          <img className="hero4-poster" src="/space/poster.webp" width="1120" height="1120" fetchPriority="high" alt="" />
          <canvas className="lens" width="1000" height="1000" />
          {plates.slice(0, 4).map(([name, width, height]) => (
            <img key={name} className={`hero4-plate hero4-${name}`} data-plate={`/space/${name}.webp`} width={width} height={height} alt="" />
          ))}
        </div>
        {plates.slice(4).map(([name, width, height], index) => (
          <img key={name} className={`hero4-field hero4-${name}`} data-plate={`/space/${name}.webp`}
            data-depth={[.32, .88, .23, .68][index]} data-exposure={[.46, .67, .65, .83][index]}
            width={width} height={height} alt="" />
        ))}
      </div>
      <svg className="hero4-trace" ref={trace} aria-hidden="true">
        <defs>
          <linearGradient id="hero4-print-light" x2="0" y2="1">
            <stop stopColor="#92e7fa" />
            <stop offset="1" stopColor="#ffd9aa" />
          </linearGradient>
        </defs>
        <path pathLength="1" />
      </svg>

      <div className="wrap hero4-copy">
        <h1 id="home-title">Ajay Desai<i className="name-baseline" aria-hidden="true" /></h1>
        <p>Software Engineer · Applied AI</p>
        <div className="routes hero4-routes">
          <a className="action" href="#projects">Selected work <span aria-hidden="true">↓</span></a>
          <a className="text-link" href="#contact">Get in touch <span aria-hidden="true">↗</span></a>
        </div>
        <div className="home-tools">
          <Resumes />
        </div>
      </div>
    </section>
  );
}

Hero.propTypes = { paused: PropTypes.bool };
