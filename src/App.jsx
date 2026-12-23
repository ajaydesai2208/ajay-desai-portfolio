import useScrollPace from "./useScrollPace";
import { bindJourneySound } from "./components/media-sound";
import Proof from "./sections/Proof";
import { useSceneProgress } from "./scene";
import { useEffect, useState } from "react";
import Cockpit from "./components/Cockpit";
import Navbar from "./sections/Navbar";
import Hero from "./sections/Hero";
import About from "./sections/About";
import Projects from "./sections/Projects";
import Experiences from "./sections/Experiences";
import Contact from "./sections/Contact";
import BuildStory from "./components/BuildStory";
import Footer from "./sections/Footer";
import "./orbit.css";

export default function App() {
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    let active = true;
    let stop;
    const timer = setTimeout(() => import("./sections/flightPath").then(({ default: navigate }) => {
      if (active) stop = navigate();
    }).catch(console.error), 220);
    return () => { active = false; clearTimeout(timer); stop?.(); };
  }, []);
  useSceneProgress(paused);
  useScrollPace(paused);
  useEffect(bindJourneySound, []);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setPaused(preference.matches);
    preference.addEventListener("change", change);
    return () => preference.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (paused) document.querySelectorAll("video").forEach(video => video.pause());
    document.documentElement.toggleAttribute("data-paused", paused);
  }, [paused]);
  return (
    <>
      <a href="#about" className="skip">Skip introduction</a>
      <Cockpit />
      <Navbar paused={paused} toggle={() => setPaused(!paused)} />
      <main>
        <Hero paused={paused} />
        <About />
        <Experiences paused={paused} />
        <Proof />
        <Projects paused={paused} />
        <div className="return43" aria-hidden="true">
          <svg><path pathLength="1" /></svg>
        </div>
        <Contact />
      </main>
      <Footer />
      <BuildStory />
    </>
  );
}
