import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";

export default function Navbar({ paused, toggle }) {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const bar = useRef(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const sections = [...document.querySelectorAll("main > section")];
    const links = [...bar.current.querySelectorAll("a[href^='#']")];
    let restoreFrame;
    // A cold fragment navigation can run before React mounts its destination.
    if (location.hash && scrollY === 0) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    }
    // Some browsers revisit the old fragment instead of the point the reader left.
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const link = event.target.closest("a[href^='#']");
      if (link && link.hash !== location.hash) {
        history.replaceState({ ...history.state, readingPosition: scrollY }, "");
      }
    }, { signal });
    window.addEventListener("popstate", ({ state }) => {
      cancelAnimationFrame(restoreFrame);
      if (Number.isFinite(state?.readingPosition)) {
        restoreFrame = requestAnimationFrame(() => scrollTo(0, state.readingPosition));
      }
    }, { signal });
    function shade() {
      bar.current.classList.toggle("shaded", scrollY > 36);
      const active = sections.filter(el =>
        el.getBoundingClientRect().top <= innerHeight * .35).at(-1);
      for (const link of links) {
        if (link.hash === "#" + active?.id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
    }
    shade();
    window.addEventListener("scroll", shade, { passive: true, signal });
    window.addEventListener("resize", shade, { signal });
    return () => {
      controller.abort();
      cancelAnimationFrame(restoreFrame);
    };
  }, []);
  return (
    <header ref={bar} className={open ? "expanded" : ""} onKeyDown={event => {
      if (open && event.key === "Escape") {
        setOpen(false);
        menu.current.focus();
      }
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <nav className="wrap" aria-label="Main">
        <a className="monogram" href="#home" aria-label="Ajay Desai home" onClick={() => setOpen(false)}>
          <svg viewBox="0 0 48 42" width="45" aria-hidden="true">
            <path d="M4 34 20 6l14 28H22l-4-8h9M28 6h3a14 14 0 0 1 8 26" stroke="currentColor" strokeWidth="4" fill="none"/>
            <circle cx="8" cy="11" r="3" fill="var(--signal)"/>
          </svg>
        </a>
        <button className="menu" ref={menu} aria-expanded={open} aria-controls="links" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
        <div id="links" onClick={() => setOpen(false)}>
          <a href="#about">About</a><a href="#experience">Experience</a><a href="#projects">Work</a>
        </div>
        <button className="motion-switch" aria-label={paused ? "Play motion" : "Pause motion"} title={paused ? "Play motion" : "Pause motion"} onClick={toggle}>
          <svg viewBox="0 0 20 20" width="18" fill="currentColor" aria-hidden="true">
            <path d={paused ? "M5 3 17 10 5 17Z" : "M5 3h3v14H5zM12 3h3v14h-3z"}/>
          </svg>
        </button>
        <a className="reach" href="#contact" onClick={() => setOpen(false)}>Contact <span aria-hidden="true">↗</span></a>
      </nav>
    </header>
  );
}
Navbar.propTypes = { paused: PropTypes.bool.isRequired, toggle: PropTypes.func.isRequired };
