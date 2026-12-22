import { useEffect, useLayoutEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { myProjects } from "../constants";
import "./work4.css";
import { historyProject, historyProofOrigin } from "./projectHistory";
import { captureCut, playCut } from "./cuts";

const subjects = {
  finquant: "[data-chart-selected=true] .quant-mark:last-child",
  lapchat: ".signal43-connection",
  legal: ".shelf-legal-page h3",
  feedback: "mark[data-phrase]",
  vaaj: ".signal43-frame",
  fridge: ".fridge-meal:nth-child(2) .fridge-plate img",
  findash: ".sales-observation[data-december]",
  flight: ".route-flight-track[data-selected=true]",
  files: ".signal43-file-choice",
  chat: ".signal43-start",
  anime: "label[for=shelf-anime-signal]",
};
const modules = import.meta.glob("../products/*.jsx");
const keys = ["", "legal", "findash", "fridge", "vaaj", "finquant", "files", "anime", "finsight", "feedback", "lapchat", "flight", "chat"];
const hints = ["", "Check a renewal clause", "Correct the forecast", "Cook with what’s left", "Find a clip", "Compare two stocks", "Schedule a delivery", "Rate three titles", "Reconcile a purchase", "Find a missed request", "Recover a message", "Compare two routes", "Run both ends"];
const projects = myProjects.map(p => ({...p, slug: keys[p.id], hint: hints[p.id]}));
function fromHash() {
  return projects.find(p => "#" + p.slug === location.hash);
}

export default function Projects({ paused }) {
  const [current, select] = useState(() => fromHash() ||
    projects.find(p => p.slug === historyProject(location.hash, history.state)) || projects[0]);
  const [loaded, setLoaded] = useState({});
  const [versions, setVersions] = useState({});
  const [near, setNear] = useState(false);
  const [picker, setPicker] = useState(false);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState("");
  const theatre = useRef(null);
  const revealed = useRef(new Set());
  const transition = useRef(null);
  const prepared = useRef(new Map());
  const stage = useRef(null);
  const dialog = useRef(null);
  const navigating = useRef(false);
  const launcher = useRef(null);
  const title = useRef(null);
  const section = useRef(null);
  const proofVisit = useRef(history.state?.proofVisit);
  const {slug, id, href, subDescription, tags} = current;
  const index = projects.indexOf(current);
  const ready = Boolean(loaded[slug]);
  const [attempt, retry] = useState(0);

  // WebKit can re-anchor a cold fragment below the fixed bar as the
  // lazy study replaces its placeholder. Never fight subsequent user input.
  const initialFragment = useRef(location.hash);
  useLayoutEffect(() => {
    const hash = initialFragment.current;
    if (!hash || (hash !== "#projects" && hash !== "#" + slug)) return;
    const controller = new AbortController();
    const cancel = () => {
      initialFragment.current = "";
      controller.abort();
    };
    for (const event of ["pointerdown", "wheel", "touchstart", "keydown", "popstate"]) {
      window.addEventListener(event, cancel, {signal:controller.signal, passive:true});
    }
    let frame;
    if (ready) {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (initialFragment.current === location.hash && hash === location.hash) {
            const top = title.current.getBoundingClientRect().top;
            if (top >= 0 && top < document.querySelector(".site-nav").offsetHeight + 8) {
              stage.current.scrollIntoView({block:"start", behavior:"instant"});
            }
          }
          cancel();
        });
      });
    }
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, [ready, slug]);

  useEffect(() => {
    const observe = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setNear(true);
        observe.disconnect();
      }
    }, { rootMargin: "900px" });
    const visibility = new IntersectionObserver(entries => setVisible(entries.at(-1).isIntersecting));
    observe.observe(section.current);
    visibility.observe(stage.current);
    let restore;
    let guard;
    let pendingProof;

    function rememberProof(event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.altKey || event.shiftKey) return;
      const link = event.target.closest("[data-project-origin]");
      if (!link || link.hash === location.hash) return;
      const visit = crypto.randomUUID();
      pendingProof = { hash: link.hash, visit };
      history.replaceState({
        ...history.state,
        proofOrigin: { visit, id: link.id, project: section.current.dataset.work, scroll: scrollY },
      }, "");
    }

    function restoreFocus(origin) {
      if (dialog.current.open || transition.current) return;
      const trigger = origin && document.getElementById(origin.id);
      if (trigger) {
        scrollTo({top: origin.scroll, behavior:"instant"});
        trigger.focus({preventScroll:true});
      } else {
        focusProject();
      }
      // A fast WebKit Back can clear focus after fragment restoration. Recover
      // that single blur only until the visitor makes another input.
      const target = trigger || title.current;
      guard = new AbortController();
      const { signal } = guard;
      const stop = () => guard.abort();
      const deadline = setTimeout(stop, 500);
      signal.addEventListener("abort", () => clearTimeout(deadline), { once:true });
      for (const event of ["keydown", "pointerdown", "wheel", "pagehide", "blur"]) {
        window.addEventListener(event, stop, {signal, passive:true});
      }
      target.addEventListener("focusout", event => {
        if (event.relatedTarget) return;
        queueMicrotask(() => {
          if (!signal.aborted && document.hasFocus() && document.activeElement === document.body &&
              target.isConnected && !dialog.current.open) target.focus({preventScroll:true});
        });
      }, {signal, once:true});
    }
    function change(event) {
      guard?.abort();
      cancelAnimationFrame(restore);
      transition.current = null;
      const origin = event && historyProofOrigin(history.state, proofVisit.current);
      // The native fragment click creates the entry. Pair it with its origin
      // so a later traversal can distinguish Back from Forward.
      if (event && pendingProof?.hash === location.hash && history.state === null) {
        history.replaceState({ proofVisit: pendingProof.visit }, "");
      }
      pendingProof = undefined;
      proofVisit.current = history.state?.proofVisit;
      const destination = fromHash() || projects.find(p =>
        p.slug === (origin?.project ?? historyProject(location.hash, history.state)));
      if (dialog.current.open) dialog.current.close();
      if (!destination) return;
      setNear(true);
      select(destination);
      revealed.current.add(destination.slug);
      // popstate precedes restoration of the previous entry's scroll position.
      restore = requestAnimationFrame(() => {
        // WebKit finishes updating the fragment's sequential focus start after layout.
        restore = requestAnimationFrame(() => restoreFocus(origin));
      });
    }
    if (fromHash() || historyProject(location.hash, history.state)) change();
    document.addEventListener("click", rememberProof);
    window.addEventListener("popstate", change);
    return () => {
      guard?.abort();
      cancelAnimationFrame(restore);
      document.removeEventListener("click", rememberProof);
      window.removeEventListener("popstate", change);
      observe.disconnect();
      visibility.disconnect();
    };
  }, []);

  // Warm only the next instrument, while the current one is on screen.
  useEffect(() => {
    if (!visible || !ready || navigator.connection?.saveData || navigator.onLine === false) return;
    const next = projects[(index + 1) % projects.length];
    if (loaded[next.slug]) return;
    const load = modules["../products/" + next.slug + ".jsx"];
    if (!load) return;
    let live = true;
    load().then(module => {
      if (!live) return;
      prepared.current.set(next.slug, module.default);
      // Warm the two dish photographs with the module, never at page load.
      for (const src of module.default.previewImages ?? []) {
        const image = new Image();
        image.fetchPriority = "low";
        image.src = src;
      }
    }).catch(() => {
      if (live) setFailed(next.slug);
    });
    return () => { live = false; };
  }, [index, loaded, ready, visible]);

  useEffect(() => {
    if (!near || ready) return;
    let live = true;
    const load = modules["../products/" + slug + ".jsx"];
    if (!load) { setFailed(slug); return; }
    load().then(mod => {
      if (live) setLoaded(prev => ({ ...prev, [slug]: mod.default }));
    }).catch(() => { if (live) setFailed(slug); });
    return () => { live = false; };
  }, [slug, near, ready, attempt]);

  useLayoutEffect(() => {
    if (!visible || paused || picker) stage.current.querySelectorAll("video").forEach(v => v.pause());
    stage.current.querySelectorAll("[hidden] video").forEach(v => v.pause());
  }, [visible, paused, slug, picker]);

  function choose(event, p) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    transition.current = paused || p === current ? null :
      captureCut(theatre.current, event.currentTarget, slug, p.slug);
    if (dialog.current.open) dialog.current.close();
    if (location.hash !== "#" + p.slug) {
      history.replaceState({ ...history.state, project: slug }, "");
      history.pushState({project:p.slug}, "", "#" + p.slug);
      proofVisit.current = undefined;
    }
    navigating.current = true;
    setPicker(false);
    setFailed("");
    retry(0);
    setNear(true);
    const Component = prepared.current.get(p.slug);
    if (Component && !loaded[p.slug]) {
      setLoaded(previous => ({...previous, [p.slug]:Component}));
      prepared.current.delete(p.slug);
    }
    select(p);
    if (current === p) focusProject();
  }

  function focusProject() {
    navigating.current = false;
    title.current.focus({preventScroll:true});
    const top = stage.current.getBoundingClientRect().top;
    if (top < document.querySelector(".site-nav").offsetHeight || top > innerHeight * .35) stage.current.scrollIntoView({ block:"start", behavior:"instant" });
  }

  useLayoutEffect(() => {
    if (navigating.current) focusProject();
  }, [slug]);

  useLayoutEffect(() => {
    if (paused || picker || failed === slug) transition.current = null;
    if (!ready || !transition.current) return;
    const cut = transition.current;
    transition.current = null;
    return playCut(theatre.current, cut);
  }, [slug, ready, paused, picker, failed]);

  useEffect(() => {
    if (!ready || !visible || picker || revealed.current.has(slug)) return;
    const element = theatre.current.querySelector(".frame41:not([hidden])");
    const target = subjects[slug] && element?.querySelector(subjects[slug]);
    if (!target || paused) return;
    let timeout;
    let playing = false;
    const controller = new AbortController();
    const observer = new IntersectionObserver(entries => {
      const entry = entries.at(-1);
      if (!entry.isIntersecting || entry.intersectionRatio < .6 || document.hidden) {
        if (playing) stop();
        return;
      }
      playing = true;
      revealed.current.add(slug);
      element.setAttribute("data-intro", "");
      timeout = setTimeout(stop, 1100);
    }, { threshold: .6, rootMargin: "-68px 0px -30px 0px" });
    function stop() {
      clearTimeout(timeout);
      controller.abort();
      observer.disconnect();
      element.removeAttribute("data-intro");
    }
    function observe() {
      if (!document.hidden) observer.observe(target);
      else if (playing) stop();
      else observer.disconnect();
    }
    observe();
    document.addEventListener("visibilitychange", observe, { signal:controller.signal });
    for (const event of ["pointerdown", "keydown", "focusin"]) {
      element.addEventListener(event, stop, { capture:true, signal:controller.signal });
    }
    return stop;
  }, [ready, visible, paused, picker, slug]);

  return <section data-work={slug} className="work41" ref={section} id="projects">
    <div className="register41" data-cut aria-hidden="true">
      <div className="slip41" />
    </div>
    <div className="wrap">
      <div className="work-bar">
        <h2>Selected work</h2>
        <button ref={launcher} className="pick41" aria-haspopup="dialog" onClick={() => {
          launcher.current.focus({ preventScroll:true });
          setPicker(true);
          dialog.current.showModal();
        }}>All 12 projects <span aria-hidden="true">☷</span></button>
      </div>
      <dialog className="library41" aria-labelledby="library-title" ref={dialog} onClose={() => setPicker(dialog.current.open)}>
        <form method="dialog"><h2 id="library-title">Choose a project</h2><button aria-label="Close projects">×</button></form>
        <nav aria-label="Choose a project">
          {projects.map(p => <a key={p.id} href={"#" + p.slug} onClick={e => choose(e, p)}
            aria-current={p === current ? "true" : undefined}>
            <img loading="lazy" width="80" height="52" alt="" src={"/space/preview-" + p.slug + ".webp"} />
            <strong>{p.title}</strong><span>{p.hint}</span>
          </a>)}
        </nav>
      </dialog>
      <article ref={stage} className="stage41" aria-labelledby="product-title">
        {projects.map(p => <span key={p.id} className="landing41" id={p.slug} />)}
        <div className="product-head">
          <div><h3 key={slug} id="product-title" tabIndex="-1" ref={title}>{current.title}</h3>
          <p>{current.description}</p></div>
          <button className="restart41" onClick={() => setVersions(prev => ({ ...prev, [slug]: (prev[slug] || 0) + 1 }))}>Reset ↺</button>
        </div>
        <span role="status" className="sr-only">{versions[slug] ? current.title + " reset " + versions[slug] : current.title}</span>
        <div ref={theatre} className="theatre41" data-selected={slug}>
          {Object.entries(loaded).map(([key, Component]) =>
            <div key={key} hidden={key !== slug} className="frame41" data-product={key}>
              <Component key={versions[key] || 0} paused={paused} active={visible && !picker && key === slug} />
            </div>)}
          {!ready && <div className="waiting41" role="status">{failed === slug
            ? <button onClick={() => { if (attempt) { window.location.reload(); return; } setFailed(""); retry(1); }}>Couldn’t open this study. {attempt ? "Reload page" : "Retry"}</button>
            : "Loading " + current.title + "…"}</div>}
        </div>
        <div className="proof41">
          <details key={slug}><summary>How it works</summary>
            {subDescription.map(line => <p key={line}>{line}</p>)}<p>{tags.join(" · ")}</p>
          </details>
          <a className="text-link" href={href}>{id === 1 ? "Syracuse" : "Source"} ↗</a>
        </div>
      </article>
      <nav className="neighbors41" aria-label="Other projects">
        {[-1, 1].map(direction => {
          const p = projects[(index + direction + projects.length) % projects.length];
          return <a href={"#" + p.slug} key={p.id} onClick={e => choose(e,p)}>
            {slug === "finquant" && p.slug === "lapchat" &&
              <svg className="quote43" viewBox="275 0 205 200" preserveAspectRatio="none" aria-hidden="true">
                <use href="#active-price-line" />
              </svg>}
            <span aria-hidden="true">{direction === 1 ? "→" : "←"}</span>
            <img loading="lazy" width="100" height="65" alt="" src={"/space/preview-" + p.slug + ".webp"} />
            <div><strong>{p.title}</strong><small>{p.hint}</small></div>
          </a>;
        })}
      </nav>
    </div>
    <div className="return43-gap" aria-hidden="true" />
  </section>;
}
Projects.propTypes = { paused: PropTypes.bool.isRequired };
