import { useEffect, useRef } from "react";
import { connectPortrait } from "./portraitTransfer.js";
import "./chapters41.css";

const portrait = {
  src: "/flight/ajay-sm.webp",
  srcSet: "/flight/ajay-sm.webp 860w, /flight/ajay.webp 1600w",
  sizes: "(max-width: 760px) 88vw, (max-width: 1360px) 48vw, 650px",
  width: 860, height: 1147, loading: "lazy", decoding: "async",
};
const flight = [[-1, .13], [-1, .065], [-1, .02], [1, 0], [1, .045], [1, .09], [1, .14]];

export default function About() {
  const print = useRef(null);
  useEffect(() => connectPortrait(print.current), []);

  return (
    <section className="chapter41-about" data-scene data-cut="home-about" id="about" aria-labelledby="about-title">
      <div className="chapter41-about-layout">
        <figure className="chapter41-sheet">
          <div className="chapter41-print" ref={print}>
            <svg className="chapter41-ray" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path d="M0 0C24 1 72 3 94 35" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="chapter41-aperture">
              <img {...portrait} alt="Ajay Desai outdoors in the evening sun" />
              <div className="gravity-strips" aria-hidden="true">
                {flight.map(([side, delay], i) => (
                  <div key={i} style={{ "--side": side, "--lag": delay, "--slot": i }}>
                    <img {...portrait} alt="" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </figure>
        <div className="chapter41-bio">
          <p className="chapter41-location">About · New York, NY</p>
          <h2 className="section-title" id="about-title">I’m Ajay</h2>
          <p>I build software for jobs that have too many steps.</p>
          <p>My favorite reaction is “Wait, that’s it?”</p>
          <a className="text-link" href="#experience">See where I’ve worked <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}
