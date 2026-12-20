import { useEffect, useState } from "react";
import Navbar from "./sections/Navbar";
import Hero from "./sections/Hero";
import About from "./sections/About";
import Projects from "./sections/Projects";
import Experiences from "./sections/Experiences";
import Contact from "./sections/Contact";
import Footer from "./sections/Footer";
import "./orbit.css";

export default function App() {
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setPaused(preference.matches);
    preference.addEventListener("change", change);
    return () => preference.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-paused", paused);
  }, [paused]);
  return (
    <>
      <a href="#about" className="skip">Skip introduction</a>
      <Navbar paused={paused} toggle={() => setPaused(!paused)} />
      <main>
        <Hero paused={paused} />
        <About />
        <Experiences />
        <Projects />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
