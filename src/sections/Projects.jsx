import { flushSync } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { myProjects } from "../constants";
import "./work4.css";
import "./contact-sheet.css";
import { historyProject, historyProofOrigin } from "./projectHistory";
import { captureCut, playCut } from "./cuts";

const modules = import.meta.glob("../products/*.jsx");
const keys = ["", "legal", "findash", "fridge", "vaaj", "finquant", "files", "anime", "finsight", "feedback", "lapchat", "flight", "chat"];
const hints = ["", "Check a renewal clause", "Correct the forecast", "Cook with what’s left", "Find a clip", "Compare two stocks", "Schedule a delivery", "Rate three titles", "Reconcile a purchase", "Find a missed request", "Recover a message", "Compare two routes", "Run both ends"];
const challenges = {
  finsight: ["Why is the ledger $8 short?", "Sync the sample account, import $8 and repeat the sync."],
  finquant: ["Which stock had the larger percentage gain?", "Rebase both prices to 100 and compare the final values."],
  lapchat: ["Did the message arrive twice?", "Drop acknowledgments, send once and step through a retry."],
  legal: ["What supports the renewal deadline?", "Ask when renewal is due, then remove the handbook."],
  feedback: ["Which request did the model miss?", "Reveal the extraction and compare it with the search complaint."],
  vaaj: ["Which prompt produced the eclipse?", "Search for “Solar” and open the clip beside its prompt."],
  fridge: ["What can you cook without cheese?", "Take cheese out of the fridge and open the remaining recipe."],
  findash: ["How does one sale change January?", "Record the missing $780 sale and check the forecast."],
  flight: ["How much time does a stop add?", "Switch to the connecting flight and change its arrival time."],
  files: ["When does the attachment leave?", "Schedule a file and advance the clock to its delivery date."],
  chat: ["What closes a two-way connection?", "Start the server, connect the client and send “bye”."],
  anime: ["Can one rating flip the ranking?", "Submit the ratings, then lower Paper Signal to 7 and resubmit."],
};
const projects = myProjects.map(p => {
  const slug = keys[p.id];
  const [question, action] = challenges[slug];
  return {...p, slug, hint: hints[p.id], question, action};
});
function fromHash() {
  return projects.find(p => "#" + p.slug === location.hash);
}


function focusProject(project) {
  const node = document.getElementById(project.slug);
  node.querySelector("h3").focus({preventScroll:true});
  node.scrollIntoView({block:"start",behavior:"instant"});
}

function Study({current, index, shown, paused, picker, Component, failed, retry, manual}) {
  const {slug, id, href, tags, subDescription} = current;
  const stage = useRef(null);
  const [version, update] = useState(0);
  const [visible, show] = useState(false);
  const [step, setStep] = useState(0);
  const heading = index ? "title-" + slug : "product-title";
  const preview = paused || manual.has(slug) ? null : step;
  function takeOver(event) {
    if (event.type === "pointerdown" && event.pointerType === "touch") return;
    if (manual.has(slug)) return;
    manual.add(slug);
    setStep(null);
  }
  function reset() {
    manual.add(slug);
    update(v=>v+1);
  }
  useLayoutEffect(() => {
    const node = stage.current.querySelector(".theatre41");
    let raf, last;
    function measure() {
      raf = 0;
      if (manual.has(slug) || paused || picker) return;
      const rect = node.getBoundingClientRect();
      // Measure the actual product, not its introduction. Delay the first
      // decision until a useful amount of the instrument is on screen.
      const distance = innerHeight - rect.top;
      // On phones the result can be several rows below its input.
      const extra = innerWidth <= 690 ? ({
        anime: 335, feedback: 245, vaaj: 225, legal: 180, lapchat: 140,
        finquant: 90, findash: 110, chat: 170, finsight: 145,
      }[slug] || 0) : 0;
      const progress = (distance - innerHeight * .16) / (innerHeight * .80 + extra);
      const next = Math.max(0,Math.min(3,Math.floor(progress*3.5)));
      if (next !== last) setStep(next);
      last = next;
    }
    function queue() { if (!raf) raf = requestAnimationFrame(measure); }
    const observer = new IntersectionObserver(entries => {
      const on = entries.at(-1).isIntersecting;
      show(on);
      if (on) {
        measure();
        window.addEventListener("scroll",queue,{passive:true});
      } else window.removeEventListener("scroll",queue);
    });
    observer.observe(node);
    window.addEventListener("resize",queue);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll",queue);
      window.removeEventListener("resize",queue);
      cancelAnimationFrame(raf);
    };
  },[slug,manual,paused,picker,Component]);
  return (
      <article hidden={!shown} id={slug} ref={stage} className="stage41" aria-labelledby={heading}>

        <div className="product-head">
          <div><h3 key={slug} id={heading} tabIndex="-1">{current.title}</h3>
          <p>{current.description} <span className="sheet-cue">{current.action}</span></p></div>
          <button className="restart41" onClick={() => reset()}>Reset ↺</button>
          <div className="project-film">
            <canvas className="instrument-drawing" width="980" height="460" aria-hidden="true" />
            <button type="button" className="project-replay" aria-label={"Replay " + current.title + " animation"} title="Replay animation">↻</button>
          </div>
        </div>

        <span role="status" className="sr-only">{version ? current.title + " reset " + version : current.title}</span>
        <div className="theatre41" data-selected={slug} data-preview={preview ?? "manual"}
          onPointerDownCapture={takeOver} onClickCapture={takeOver} onKeyDownCapture={takeOver} onFocusCapture={takeOver}>
          {Component ? <div className="frame41" data-product={slug}>
            <Component key={version} paused={paused} active={visible && !picker} preview={preview} />
          </div> : <div className="waiting41" role="status">{failed ?
            <button onClick={retry}>Couldn’t open this study. Retry</button> : "Loading " + current.title + "…"}</div>}
        </div>
        <div className="proof41">
          <details key={slug}><summary>How it works</summary>
            {subDescription.map(line => <p key={line}>{line}</p>)}<p>{tags.join(" · ")}</p>
          </details>
          <a className="text-link" href={href}>{id === 1 ? "Syracuse" : "Source"} ↗</a>
        </div>

      </article>
  );
}
Study.propTypes = {
  current: PropTypes.object.isRequired, index: PropTypes.number.isRequired,
  shown: PropTypes.bool.isRequired, paused: PropTypes.bool.isRequired,
  picker: PropTypes.bool.isRequired, Component: PropTypes.elementType,
  failed: PropTypes.bool, retry: PropTypes.func.isRequired, manual: PropTypes.instanceOf(Set).isRequired
};

export default function Projects({paused}) {
  const [current,select] = useState(() => fromHash() || projects[0]);
  const [slot,setSlot] = useState(() => current.slug === "finsight" ? "lapchat" : current.slug);
  function reveal(project) {
    if (project.slug !== "finsight") setSlot(project.slug);
    select(project);
  }
  const [picker,setPicker] = useState(false);
  const [near,setNear] = useState(false);
  const [loaded,setLoaded] = useState({});
  const [attempt,retry] = useState(0);
  const section = useRef(null);
  const dialog = useRef(null);
  const launcher = useRef(null);
  const transition = useRef(null);
  const proofVisit = useRef(history.state?.proofVisit);
  const manual = useRef(new Set());
  const initial = useRef(location.hash);
  const ready = Object.keys(loaded).length > 0;
  useLayoutEffect(() => {
    // A cold Contact jump can land before the lazy products above it mount.
    // Correct the anchor once after layout, unless the visitor took control.
    function rememberDestination() {
      if (!ready) {
        initial.current = location.hash;
        if (location.hash === "#contact" || fromHash()) setNear(true);
      }
    }
    const cancel = () => {initial.current = "";};
    const signal = new AbortController();
    for (const type of ["wheel","touchstart","keydown","pointerdown","popstate"]) {
      window.addEventListener(type,cancel,{signal:signal.signal,passive:true});
    }
    window.addEventListener("hashchange",rememberDestination,{signal:signal.signal});
    if (ready && initial.current) {
      const target = document.getElementById(initial.current.slice(1));
      if (target && (target.matches(".stage41") || target.closest(".shell4-contact"))) {
        target.scrollIntoView({block:"start",behavior:"instant"});
      }
      cancel();
    }
    return ()=>signal.abort();
  },[ready]);

  useEffect(()=>{
    const root = section.current;
    if (["#contact","#projects"].includes(location.hash)) setNear(true);
    const warm = new IntersectionObserver(entries=>{
      if (entries.some(e=>e.isIntersecting)) {setNear(true);warm.disconnect();}
    },{rootMargin:"1800px"});
    warm.observe(root);
    let observer;
    function track() {
      observer?.disconnect();
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          select(projects.find(p => p.slug === entry.target.id));
        }
      }, {rootMargin:`-${innerHeight*.34}px 0px -${innerHeight*.54}px 0px`});
      root.querySelectorAll(".stage41").forEach(el => observer.observe(el));
    }
    track();
    window.addEventListener("resize",track);
    return ()=>{warm.disconnect();observer.disconnect();window.removeEventListener("resize",track);};
  },[]);

  useEffect(()=>{
    if (!near) return;
    let live = true;
    // Mount in one layout pass so a late module cannot shift the reader's position.
    Promise.all(["finsight",slot].map(async slug=>{
      try { return [slug,(await modules["../products/"+slug+".jsx"]()).default]; }
      catch { return [slug,null]; }
    })).then(entries=>{if (live) setLoaded(prev=>({...prev,...Object.fromEntries(entries)}));});
    return ()=>{live=false;};
  },[near,attempt,slot]);

  useEffect(()=>{
    let restore, guard, pendingProof;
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

    function restoreFocus(origin, destination) {
      if (dialog.current.open || transition.current) return;
      const trigger = origin && document.getElementById(origin.id);
      if (trigger) {
        scrollTo({top: origin.scroll, behavior:"instant"});
        trigger.focus({preventScroll:true});
      } else {
        focusProject(destination);
      }
      // A fast WebKit Back can clear focus after fragment restoration. Recover
      // that single blur only until the visitor makes another input.
      const target = trigger || document.getElementById(destination.slug).querySelector("h3");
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
      transition.current?.();
      transition.current = null;
      const origin = event && historyProofOrigin(history.state, proofVisit.current);
      // The native fragment click creates the entry. Pair it with its origin
      // so a later traversal can distinguish Back from Forward.
      if (event && pendingProof?.hash === location.hash && history.state === null) {
        history.replaceState({ proofVisit: pendingProof.visit }, "");
      }
      pendingProof = undefined;
      proofVisit.current = history.state?.proofVisit;
      const destination = (event && history.state?.returnStudy && projects.find(p=>p.slug===history.state.returnStudy)) || fromHash() || projects.find(p =>
        p.slug === (origin?.project ?? historyProject(location.hash, history.state)));
      if (dialog.current.open) dialog.current.close();
      if (!destination) return;
      manual.current.add(destination.slug);
      setNear(true);
      if (projects.some(p=>p.slug===history.state?.second && p.slug!=="finsight")) setSlot(history.state.second);
      reveal(destination);

      // popstate precedes restoration of the previous entry's scroll position.
      restore = requestAnimationFrame(() => {
        // WebKit finishes updating the fragment's sequential focus start after layout.
        restore = requestAnimationFrame(() => restoreFocus(origin, destination));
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

    };
  }, []);


  function choose(event,p,source=current) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    const theatre = project=>document.getElementById(project.slug).querySelector(".theatre41");
    transition.current?.();
    transition.current = null;
    const cut = paused || p===source ? null : captureCut(theatre(source),event.currentTarget,source.slug,p.slug);
    if (dialog.current.open) dialog.current.close();
    if (location.hash !== "#" + p.slug) {
      const previous = fromHash()?.slug || (location.hash === "#projects" ? "finsight" : source.slug);
      history.replaceState({...history.state,project:previous,returnStudy:previous,second:slot},"");
      history.pushState({project:p.slug},"","#"+p.slug);
      proofVisit.current=undefined;
    }
    if (!ready) initial.current = "#" + p.slug;
    manual.current.add(p.slug);
    flushSync(() => { setPicker(false); reveal(p); setNear(true); });
    focusProject(p);
    if (cut) {
      const raf=requestAnimationFrame(()=>{transition.current=playCut(theatre(p),cut);});
      transition.current=()=>cancelAnimationFrame(raf);
    }
  }
  return <section data-work={current.slug} className="work41" ref={section} id="projects">
    <div className="register41" data-cut aria-hidden="true"><div className="slip41" /></div>
    <div className="wrap">
      <div className="work-bar">
        <h2>Selected work</h2>
      </div>
      <dialog className="library41 contact-sheet" aria-labelledby="library-title" ref={dialog} onClose={() => setPicker(dialog.current.open)}>
        <form method="dialog"><h2 id="library-title">Choose a project</h2><button aria-label="Close projects">×</button></form>
        <nav aria-label="Choose a project">
          {projects.map((p, position) => <a key={p.id} style={{"--tile":position}} onPointerMove={event=>{
              if (paused || event.pointerType==="touch") return;
              const tile = event.currentTarget, rect = tile.getBoundingClientRect();
              tile.style.setProperty("--glint", (event.clientX-rect.left)/rect.width*100+"%");
            }} href={"#" + p.slug} onClick={e => choose(e, p)}
            aria-current={p === current ? "true" : undefined}>
            <div className="sheet-negative" style={{"--result": `url("/space/voyage-${p.slug}-result.webp")`}}>
              <img loading="lazy" width="512" height="256" alt="" src={"/space/voyage-" + p.slug + ".webp"} />
              <small aria-hidden="true">{String(position + 1).padStart(2, "0")}</small>
            </div>
            <strong>{p.title}</strong>
            <span>{p.question}</span>

          </a>)}
        </nav>
      </dialog>

      {projects.map((project,index)=><Study key={project.slug} current={project} index={index}
        shown={project.slug==="finsight" || project.slug===slot} paused={paused} picker={picker} manual={manual.current} Component={loaded[project.slug]}
        failed={loaded[project.slug]===null} retry={()=>retry(n=>n+1)} />)}
        <button ref={launcher} className="pick41" aria-haspopup="dialog" onClick={() => {
          launcher.current.focus({ preventScroll:true });
          setPicker(true);
          dialog.current.showModal();
          dialog.current.scrollTop = 0;
        }}><span className="stack" aria-hidden="true">{["vaaj","flight","finquant"].map(id=><img key={id} src={"/space/voyage-"+id+".webp"} loading="lazy" alt="" />)}</span>Explore all 12 projects <span aria-hidden="true">↗</span></button>
    </div>
    <div className="return43-gap" aria-hidden="true" />
  </section>;
}
Projects.propTypes = {paused: PropTypes.bool.isRequired};
