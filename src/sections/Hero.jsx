import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import HeroText from "../components/HeroText";
import ParallaxBackground from "../components/ParallaxBackground";

export default function Hero({ paused }) {
  const stage = useRef(null);
  useEffect(() => {
    if (paused) return;
    const root = stage.current;
    const suit = root.querySelector(".suit");
    const sky = root.querySelector(".landscape img");
    const path = root.querySelector(".tether path");
    const beacon = root.querySelector(".beacon");
    const total = path.getTotalLength();
    const controller = new AbortController();
    const { signal } = controller;
    let frame, last, visible, filmOpen;
    let time = 0, tilt = 0, target = 0;

    function animate(now) {
      const dt = Math.min((now - (last ?? now)) / 1000, .06);
      last = now;
      time += dt;
      tilt += (target - tilt) * (1 - Math.exp(-3 * dt));
      const rect = root.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, -rect.top / rect.height));
      const glide = p * p * (3 - 2 * p);
      sky.style.transform = `translate(${tilt * .5}%, ${p * 24}%) scale(${1.02 + glide * .19})`;
      suit.style.transform = `translate(${tilt * 6 + glide * 54}%, ${Math.sin(time * .9) * 3 + p * 34}%) rotate(${tilt * 4 + 3 * Math.sin(time * .56) - glide * 15}deg) scale(${1 + glide * 1.6})`;
      suit.style.opacity = Math.min(1, Math.max(0, (.78 - p) * 4));
      const progress = Math.min(1, .28 + p * 1.36);
      const tip = path.getPointAtLength(total * progress);
      path.style.strokeDashoffset = 1 - progress;
      beacon.setAttribute("transform", `translate(${tip.x} ${tip.y})`);
      frame = requestAnimationFrame(animate);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = null;
      if (visible && !document.hidden && !filmOpen) frame = requestAnimationFrame(animate);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", sync, { signal });
    document.addEventListener("toggle", event => {
      if (event.target.tagName === "DIALOG") {
        filmOpen = event.target.open;
        sync();
      }
    }, { signal, capture: true });
    root.addEventListener("pointermove", event => {
      target = event.clientX / innerWidth * 2 - 1;
    }, { signal });
    return () => {
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      beacon.removeAttribute("transform");
      for (const item of [sky, suit, path]) item.removeAttribute("style");
    };
  }, [paused]);

  return (
    <section id="home" ref={stage}>
      <ParallaxBackground />
      <svg className="tether" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M690 496 C545 645 830 813 937 493 C1015 268 873 338 793 610 S60 724 60 1000" />
        <g className="beacon"><circle r="9" fill="none" stroke="currentColor"/><circle r="3" fill="currentColor"/></g>
      </svg>
      <div className="suit" aria-hidden="true">
        <img src="/orbit/pilot-sm.webp" srcSet="/orbit/pilot-sm.webp 820w, /orbit/pilot.webp 1077w" sizes="30vw" alt="" />
      </div>
      <HeroText />
      <div className="wrap bearing">
        <a href="#about"><span aria-hidden="true">↓</span> Meet Ajay</a>
        <a href="#experience" className="career-shortcut">Apex · Four AI agents ↘</a>
      </div>
    </section>
  );
}
Hero.propTypes = { paused: PropTypes.bool.isRequired };
